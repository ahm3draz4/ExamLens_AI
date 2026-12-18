import {
  settings,
  available,
  record,
  updateControl,
  snapshot,
} from "@/lib/control";
import { context as tracking } from "@/lib/tracking";
import { isOwner, isAdmin } from "@/lib/auth";
import {
  google,
  registration,
  recovery,
  testEmail,
  provider,
  googleReady,
} from "@/lib/identity";
import { submitReview, reviews, reviewAdmin } from "@/lib/reviews";
import { teach } from "@/lib/professor";
import { publicSite } from "@/lib/store";
import { manage } from "@/lib/manage";
import { study } from "@/lib/study";
import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { byId, title, fail, Fault } from "@/lib/core";
import { current, publicUser, authenticate, logout } from "@/lib/auth";
import { adminAction } from "@/lib/admin";
import { reserve, save, sharedQuestions } from "@/lib/store";
import { transcribe } from "@/lib/ai";
import {
  rankTopics,
  scoreAnswer,
  chooseQuestion,
  analyze,
} from "@/lib/practice";
import { addPaper, editQuestion, removePapers } from "@/lib/papers";
import { checkOrigin, readInput, validateFile } from "@/lib/request";
import { getFile } from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const json = (data: object, status = 200) =>
  NextResponse.json(data, { status });
const ok = () => json({ ok: true });
const subjectFields = z.object({
  name: title,
  syllabus: z.array(title).max(80).optional(),
});
type Context = { params: Promise<{ route: string[] }> };

async function dispatch(req: NextRequest, context: Context) {
  checkOrigin(req);
  const { route } = await context.params;
  const [resource, id, action] = route;
  const key = req.method + " " + route.join("/");
  const body = (upload = false) => readInput(req, upload);
  if (key === "GET auth/options")
    return json({
      google: googleReady(),
      mail: !!provider(),
      recovery: !!provider() && (await settings()).recovery !== false,
    });
  if (key === "GET auth/google" || key === "GET auth/google/callback")
    return google(req, !action);
  if (["POST auth/forgot", "POST auth/verify", "POST auth/reset"].includes(key))
    return recovery(req, id, await body());
  if (key === "POST auth/register") {
    const cfg = await settings();
    if (cfg.maintenance) fail(503, "Registration paused.");
    available(cfg, "registration");
    const response = await registration(req, await body());
    const visitor = req.cookies.get("el-browser")?.value;
    if (response.status === 201 && visitor && /^[a-f0-9]{20}$/.test(visitor))
      await record({
        target: "conversion",
        actor: visitor,
        action: "Registration",
        result: "success",
      }).catch(() => {});
    return response;
  }
  if (key === "POST auth/login" || key === "POST auth/register")
    return authenticate(id, await body());
  if (key === "POST visit") {
    const { session, page, device, source, visitor, duration } = z
      .object({
        session: z.uuid(),
        visitor: z.uuid().optional(),
        duration: z.number().int().min(1000).max(1800000).optional(),
        page: z.string().regex(/^\/[a-z-]{0,30}$/),
        device: z.enum(["small", "large"]),
        source: z.enum(["direct", "internal", "external"]),
      })
      .parse(await body());
    const { ip } = await import("@/lib/identity");
    const { digest } = await import("@/lib/auth");
    await reserve("visits:" + ip(req), 300, 900000);
    const browser = visitor
      ? digest("browser:" + visitor).slice(0, 20)
      : undefined;
    await record({
      browser,
      ms: duration,
      actor: digest("visit:" + session).slice(0, 20),
      target: duration ? "duration" : "visit",
      action: page,
      result: device + " " + source,
    });
    const response = ok();
    if (browser && !duration)
      response.cookies.set("el-browser", browser, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/api/auth",
        maxAge: 1800,
      });
    return response;
  }
  if (key === "POST reviews")
    return json(await submitReview(req, await body()), 201);
  const user = await current(req);
  if (key === "POST dispute")
    return json(await submitReview(req, await body(), user), 201);
  const feature = async (action: string, count = 1) => {
    if (!isAdmin(user))
      await record({
        actor: user._id,
        action,
        target: "learning",
        result: "success",
        count,
      }).catch(() => {});
  };
  const ctx = tracking.getStore();
  if (ctx) ctx.id = user._id;
  const cfg = await settings();
  if (key === "POST factor")
    return json(
      await (await import("@/lib/factor")).factor(user, await body()),
    );
  if (
    user.factor &&
    ["owner", "admin", "manage"].includes(resource) &&
    req.method !== "GET" &&
    Date.now() - (user.step || 0) > 600000
  )
    fail(403, "Confirm sensitive access in Settings first.");
  if (resource === "owner") {
    if (!isOwner(user)) fail(403, "Owner access required.");
    if (key === "GET owner/reviews") return json(await reviews());
    if (key === "POST owner/reviews")
      return json(await reviewAdmin(user, await body()));
    if (key === "POST owner/mail") return json(await testEmail());
    if (key === "GET owner") return json(await snapshot(user, req.nextUrl));
    if (key === "POST owner")
      return json(await updateControl(user, await body()));
    if (key === "POST owner/probe") {
      const { provider } = z
        .object({ provider: z.enum(["Groq", "OpenRouter"]).optional() })
        .parse(await body());
      return json(
        await teach(
          user,
          provider
            ? {
                ...cfg,
                primary: provider,
                groq: provider === "Groq" && cfg.groq,
                router: provider === "OpenRouter" && cfg.router,
                fallback: false,
              }
            : cfg,
          {
            action: "Ask",
            material: "",
            level: "Beginner",
            query: "What is the speed and why?",
            consent: true,
            probe: true,
          },
        ),
      );
    }
    if (key === "GET owner/health")
      return json(await (await import("@/lib/storage")).health());
    fail(404, "Unknown operation.");
  }
  if (
    cfg.maintenance &&
    !isOwner(user) &&
    !["GET profile", "POST auth/logout"].includes(key)
  )
    fail(503, cfg.message || "Maintenance in progress.");
  if ((resource === "manage" || resource === "admin") && route.length <= 2) {
    if (!isAdmin(user)) fail(403, "Administrator required.");
    let result = "failure",
      action = req.method;
    let target = resource;
    const read = async (upload = false) => {
      const data = await body(upload);
      if (resource === "manage") {
        const obj = z
          .object({
            op: z.enum([
              "restore",
              "image",
              "draft",
              "publish",
              "reset",
              "account",
              "material",
              "issue",
            ]),
            owner: z.uuid().optional(),
          })
          .parse(data);
        action = obj.op;
        target = obj.owner ?? target;
      }
      return data;
    };
    try {
      const value =
        resource === "manage"
          ? await manage(
              user,
              req.method,
              Number(req.nextUrl.searchParams.get("page") || 0),
              read,
            )
          : await adminAction(user, req.method, id, read);
      result = "success";
      return json(value);
    } finally {
      if (req.method !== "GET")
        await record({
          actor: user._id,
          action: resource + "/" + action,
          target,
          result,
        });
    }
  }
  if (resource === "papers" || resource === "analyze") available(cfg, "papers");
  if (resource === "analyze") available(cfg, "analysis");
  if (resource === "viva" || resource === "transcribe") available(cfg, "viva");
  if (resource === "transcribe") available(cfg, "speech");
  if (key === "POST teach") {
    available(cfg, "studylens");
    await reserve(user._id);
    const taught = await teach(user, cfg, await body());
    await feature("StudyLens");
    return json(taught);
  }
  if (resource === "study" && route.length <= 2) {
    if (id !== "report") available(cfg, "studylens");
    let op = "";
    const result = await study(user, req.method, id, async (upload) => {
      const raw = await body(upload);
      op = String((raw as { op?: string })?.op || "");
      return raw;
    });
    if (key === "POST study") await feature("PDF upload");
    if (op === "generate" && "count" in result)
      await feature("Generated questions", Number(result.count));
    if (op === "exam") await feature("Mock exam");
    return json(result, key === "POST study" ? 201 : 200);
  }
  if (key === "POST organize")
    return json(
      await (await import("@/lib/organize")).organize(user, await body()),
    );
  const catalog = [
    "GET stats",
    "GET questions",
    "POST viva/start",
    "POST viva/next",
    "POST grade",
  ].includes(key)
    ? await sharedQuestions()
    : [];
  const questions = [...user.questions, ...catalog];
  const page = () =>
    z.coerce
      .number()
      .int()
      .min(1)
      .max(1000000)
      .parse(req.nextUrl.searchParams.get("page") ?? "1");
  function paged<T>(rows: T[]) {
    const p = page();
    return {
      total: rows.length,
      page: p,
      [resource]: rows.slice((p - 1) * 25, p * 25),
    };
  }
  switch (key) {
    case "POST auth/logout":
      return logout(user);
    case "GET profile":
      return json({ user: publicUser(user) });
    case "PATCH profile": {
      const patch = z
        .object({ name: title.optional(), speak: z.boolean().optional() })
        .parse(await body());
      Object.assign(user, patch);
      await save(user);
      return json({ user: publicUser(user) });
    }
    case "GET stats":
      await feature("Workspace opened");
      const site = await publicSite();
      return json({
        subjects: user.subjects,
        papers: user.papers,
        questions,
        attempts: user.attempts,
        navStudy: site?.navStudy,
        announcement: site?.announcement,
        muted: !!user.muted,
        notices: user.notices || [],
        disabled: cfg.disabled,
        defaultLevel: cfg.level,
        maxQuestions: cfg.questions,
        external: cfg.external,
        topics: cfg.disabled.includes("analysis")
          ? []
          : rankTopics(
              user,
              req.nextUrl.searchParams.get("subjectId") || undefined,
              cfg.weights,
            ),
      });
    case "GET subjects":
      return json({ subjects: user.subjects });
    case "POST subjects": {
      const subject = {
        id: randomUUID(),
        ...subjectFields.parse(await body()),
      };
      if (
        user.subjects.some(
          (s) => s.name.toLowerCase() === subject.name.toLowerCase(),
        )
      )
        fail(409, "That subject already exists.");
      user.subjects.push(subject);
      await save(user);
      return json({ subject }, 201);
    }
    case "GET papers":
      return json(paged(user.papers));
    case "POST papers":
      available(cfg, "analysis");
      const paperInput = await body(true);
      const added = await addPaper(user, paperInput);
      await feature(
        (paperInput as { file?: unknown }).file ? "PDF upload" : "Pasted paper",
      );
      return json(added, 201);
    case "GET questions":
      return json(paged(questions));
    case "POST analyze": {
      const { paperId } = z.object({ paperId: title }).parse(await body());
      byId(user.papers, paperId);
      const batch = user.questions.filter((q) => q.paperId === paperId);
      await reserve(user._id);
      const similarity = await analyze(user, batch);
      (await import("@/lib/identity")).notify(
        user,
        "Topic analysis completed.",
        "analysis",
      );
      await save(user);
      await feature("Topic analysis");
      return json({ questions: batch, similarity });
    }
    case "POST transcribe": {
      const { file } = z
        .object({ file: z.instanceof(File) })
        .parse(await body(true));
      await validateFile(file, false);
      await reserve(user._id);
      return json(await transcribe(file));
    }
    case "POST viva/start":
    case "POST viva/next":
      return json({
        question: chooseQuestion(user, await body(), catalog, cfg.weights),
      });
    case "POST grade": {
      const data = await body();
      available(
        cfg,
        z.object({ mode: z.enum(["written", "viva"]) }).parse(data).mode,
      );
      const answer = await scoreAnswer(user, data, catalog);
      await feature(
        (data as { mode: string }).mode === "written" ? "Written" : "Viva",
      );
      return json(answer, 201);
    }
    case "POST feedback": {
      const { attemptId, ...rating } = z
        .object({
          attemptId: title,
          helpful: z.boolean(),
          comment: z.string().trim().max(500).optional(),
        })
        .parse(await body());
      byId(user.attempts, attemptId).rating = rating;
      await save(user);
      return ok();
    }
    case "GET history": {
      const term = (req.nextUrl.searchParams.get("q") ?? "")
        .toLowerCase()
        .slice(0, 120);
      const rows = user.attempts.filter((a) =>
        [a.question, a.topic, a.answer].some((s) =>
          s.toLowerCase().includes(term),
        ),
      );
      return json({
        ...paged(rows),
        attempts: rows.slice((page() - 1) * 25, page() * 25),
      });
    }
  }
  if (
    resource === "papers" &&
    route.length === 3 &&
    action === "file" &&
    req.method === "GET"
  ) {
    const paper = byId(user.papers, id);
    if (!paper.file) fail(404, "This paper has no file.");
    return new NextResponse(new Uint8Array(await getFile(paper.id)), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": 'attachment; filename="exam-paper.pdf"',
        "Content-Security-Policy": "sandbox; default-src 'none'",
      },
    });
  }
  if (route.length === 2) {
    if (resource === "subjects") {
      const subject = byId(user.subjects, id);
      if (req.method === "GET") return json({ subject });
      if (req.method === "PATCH") {
        const patch = subjectFields.partial().parse(await body());
        if (
          patch.name &&
          user.subjects.some(
            (s) =>
              s.id !== id && s.name.toLowerCase() === patch.name!.toLowerCase(),
          )
        )
          fail(409, "That subject already exists.");
        Object.assign(subject, patch);
        await save(user);
        return json({ subject });
      }
      if (req.method === "DELETE") {
        if (user.materials?.some((m) => m.subjectId === id))
          fail(409, "Remove the study materials in this subject first.");
        await removePapers(
          user,
          user.papers.filter((p) => p.subjectId === id).map((p) => p.id),
        );
        user.subjects = user.subjects.filter((s) => s.id !== id);
        await save(user);
        return ok();
      }
    }
    if (resource === "papers") {
      const paper = byId(user.papers, id);
      if (req.method === "GET")
        return json({
          paper,
          questions: user.questions.filter((q) => q.paperId === id),
        });
      if (req.method === "PATCH") {
        paper.title = z.object({ title }).parse(await body()).title;
        await save(user);
        return json({ paper });
      }
      if (req.method === "DELETE") {
        if (user.materials?.some((m) => m.subjectId === id))
          fail(409, "Remove the study materials in this subject first.");
        await removePapers(user, [id]);
        await save(user);
        return ok();
      }
    }
    if (resource === "questions" && req.method === "PATCH")
      return json(await editQuestion(user, id, await body()));
  }
  fail(404, "Route not found.");
}

async function handle(req: NextRequest, context: Context) {
  let response: NextResponse;
  try {
    response = await tracking.run({ id: "" }, () => dispatch(req, context));
  } catch (err) {
    if (err instanceof Fault)
      response = json({ error: err.message }, err.status);
    else if (err instanceof z.ZodError)
      response = json(
        { error: "Check required fields and input lengths." },
        400,
      );
    else
      response = json(
        { error: "Storage is temporarily unavailable. Try again later." },
        503,
      );
  }
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export { handle as GET, handle as POST, handle as DELETE, handle as PATCH };
