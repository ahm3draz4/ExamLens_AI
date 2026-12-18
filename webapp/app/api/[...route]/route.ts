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
  bank,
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
  if (key === "POST auth/login" || key === "POST auth/register")
    return authenticate(id, await body());
  const user = await current(req);
  if (resource === "manage" && route.length === 1)
    return json(
      await manage(
        user,
        req.method,
        Number(req.nextUrl.searchParams.get("page") || 0),
        body,
      ),
    );
  if (resource === "study" && route.length <= 2)
    return json(
      await study(user, req.method, id, body),
      key === "POST study" ? 201 : 200,
    );
  if (resource === "admin" && route.length <= 2)
    return json(await adminAction(user, req.method, id, body));
  const catalog = [
    "GET stats",
    "GET questions",
    "POST viva/start",
    "POST viva/next",
    "POST grade",
  ].includes(key)
    ? [...(await sharedQuestions()), ...bank]
    : bank;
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
      return json({
        subjects: user.subjects,
        papers: user.papers,
        questions,
        attempts: user.attempts,
        topics: rankTopics(
          user,
          req.nextUrl.searchParams.get("subjectId") || undefined,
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
      return json(await addPaper(user, await body(true)), 201);
    case "GET questions":
      return json(paged(questions));
    case "POST analyze": {
      const { paperId } = z.object({ paperId: title }).parse(await body());
      byId(user.papers, paperId);
      const batch = user.questions.filter((q) => q.paperId === paperId);
      await reserve(user._id);
      const similarity = await analyze(user, batch);
      await save(user);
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
      return json({ question: chooseQuestion(user, await body(), catalog) });
    case "POST grade":
      return json(await scoreAnswer(user, await body(), catalog), 201);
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
    response = await dispatch(req, context);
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
