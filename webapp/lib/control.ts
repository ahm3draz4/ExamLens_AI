import { summarize } from "./insights";
import { keyFor, freeModels, routes } from "./providers";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { type Account, fail, local } from "./core";
import { readUser, save, remote, sqlite } from "./store";
import { initial, schema, type Policy, colorsOk } from "./policy";
import { isOwner } from "./auth";
export type Entry = {
  time: number;
  count?: number;
  browser?: string;
  blocked?: boolean;
  actor: string;
  action: string;
  target: string;
  result: string;
  provider?: string;
  model?: string;
  ms?: number;
  input?: number;
  output?: number;
  cache?: boolean;
  fallback?: boolean;
};
type State = { config: Policy; history: Policy[]; revision: number };
function bootstrap(): State {
  const active =
    !!keyFor("Groq") && process.env.GROQ_VERIFIED_MODEL === initial.groqModel;
  const model = schema.shape.routerModel.safeParse(
    process.env.OPENROUTER_VERIFIED_MODEL,
  );
  const routerModel = model.success ? model.data : "";
  return {
    config: {
      ...initial,
      external: active || !!(keyFor("OpenRouter") && routerModel),
      routerModel,
    },
    history: [],
    revision: 0,
  };
}
function upgrade(config: Policy) {
  const v = { ...config } as Record<string, unknown>;
  const fallback = process.env.OPENROUTER_VERIFIED_MODEL;
  if (
    fallback &&
    !v.routerModel &&
    v.router &&
    !("routerChosen" in v) &&
    schema.shape.routerModel.safeParse(fallback).success
  )
    v.routerModel = fallback;
  if ("gemini" in v) {
    delete v.gemini;
    delete v.geminiModel;
    return schema.parse({
      ...initial,
      ...v,
      primary: "Groq",
      groqModel: initial.groqModel,
    });
  }
  return schema.parse(config);
}
function sql() {
  const db = sqlite();
  db.exec(
    "CREATE TABLE IF NOT EXISTS controls(id TEXT PRIMARY KEY,value TEXT); CREATE TABLE IF NOT EXISTS events(time INTEGER,value TEXT)",
  );
  return db;
}
async function state(): Promise<State> {
  const s = await storedState();
  return { ...s, config: upgrade(s.config), history: s.history.map(upgrade) };
}
async function storedState(): Promise<State> {
  if (local)
    return (
      JSON.parse(
        String(
          sql().prepare("SELECT value FROM controls WHERE id='main'").get()
            ?.value ?? "null",
        ),
      ) ?? bootstrap()
    );
  const row = await (
    await remote()
  ).db
    .collection<State & { _id: string }>("controls")
    .findOne({ _id: "main" });
  return row ?? bootstrap();
}
export async function settings() {
  return (await state()).config;
}
let eventIndexes: Promise<unknown> | undefined;
export async function record(e: Omit<Entry, "time">) {
  const entry = { ...e, time: Date.now() };
  if (local) {
    sql()
      .prepare("INSERT INTO events VALUES(?,?)")
      .run(entry.time, JSON.stringify(entry));
    sql()
      .prepare("DELETE FROM events WHERE time<?")
      .run(Date.now() - 90 * 86400000);
    return;
  }
  const events = (await remote()).db.collection("events");
  eventIndexes ??= Promise.all([
    events.createIndex({ time: -1 }),
    events.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
  ]).catch((error) => {
    eventIndexes = undefined;
    throw error;
  });
  await eventIndexes;
  await events.insertOne({
    ...entry,
    expires: new Date(Date.now() + 90 * 86400000),
  });
}
export function available(p: Policy, name: string) {
  if (p.disabled.some((x) => x === name))
    fail(403, "This feature is currently disabled.");
}
export async function updateControl(a: Account, raw: unknown) {
  if (!isOwner(a)) fail(403, "Owner access required.");
  const box = z
    .object({
      op: z.enum(["save", "restore", "role", "revoke", "limit", "suspend"]),
      id: z.uuid().optional(),
      confirm: z.literal("CONFIRM"),
      value: z.unknown(),
      revision: z.number().int().optional(),
    })
    .parse(raw);
  const audit = {
    actor: a._id,
    action: "owner/" + box.op,
    target: box.id ?? "settings",
  };
  await record({ ...audit, result: "requested" });
  try {
    if (box.op === "save" || box.op === "restore") {
      const prev = await state();
      if (prev.revision !== box.revision)
        fail(409, "Configuration changed. Reload before editing.");
      const config = schema.parse(
        box.op === "save"
          ? box.value
          : prev.history[z.number().int().min(0).parse(box.value)],
      );
      if (
        !colorsOk(config) ||
        new Set(config.sections).size !== config.sections.length
      )
        fail(400, "Check text contrast and section order.");
      config.routerChosen = true;
      const next = {
        config,
        revision: prev.revision + 1,
        history: [prev.config, ...prev.history].slice(0, 12),
      };
      audit.target =
        Object.keys(config)
          .filter(
            (k) =>
              JSON.stringify(config[k as keyof Policy]) !==
              JSON.stringify(prev.config[k as keyof Policy]),
          )
          .join(",") || "settings";
      if (local)
        sql()
          .prepare("INSERT OR REPLACE INTO controls VALUES('main',?)")
          .run(JSON.stringify(next));
      else
        await (
          await remote()
        ).db
          .collection<State & { _id: string }>("controls")
          .updateOne(
            { _id: "main", revision: prev.revision },
            { $set: next },
            { upsert: true },
          );
    } else {
      const target = await readUser({ _id: z.uuid().parse(box.id) });
      if (!target || isOwner(target)) fail(403, "Protected account.");
      if (box.op === "role") {
        if (target._id === process.env.ADMIN_ACCOUNT_ID)
          fail(403, "Designated evaluator role is server-managed.");
        target.operator = z.boolean().parse(box.value);
      }
      if (box.op === "suspend") target.disabled = z.boolean().parse(box.value);
      if (box.op === "limit")
        target.dailyCap = z.number().int().min(0).max(50).parse(box.value);
      if (box.op !== "limit") {
        target.session = "";
        target.expires = 0;
      }
      await save(target);
    }
    await record({ ...audit, result: "success" });
    return { ok: true };
  } catch (e) {
    await record({ ...audit, result: "failure" });
    throw e;
  }
}
export async function snapshot(a: Account, url: URL) {
  if (!isOwner(a)) fail(403, "Owner access required.");
  const end = Number(url.searchParams.get("end") || Date.now()),
    start = Number(url.searchParams.get("start") || end - 7 * 86400000);
  if (
    !Number.isFinite(end - start) ||
    end <= start ||
    end - start > 90 * 86400000
  )
    fail(400, "Select up to 90 days.");
  const view = url.searchParams.get("view");
  const withEvents =
    !view ||
    [
      "Overview",
      "Analytics",
      "AI Models",
      "Token Usage",
      "Audit Logs",
      "Email Services",
    ].includes(view);
  const withUsers =
    !view ||
    [
      "Overview",
      "Analytics",
      "Users and Administrators",
      "Token Usage",
    ].includes(view);
  const rows: Entry[] = !withEvents
    ? []
    : local
      ? sql()
          .prepare(
            "SELECT value FROM events WHERE time>=? AND time<? ORDER BY time DESC LIMIT 20001",
          )
          .all(start, end)
          .map((x) => JSON.parse(String(x.value)))
      : await (
          await remote()
        ).db
          .collection<Entry>("events")
          .find(
            { time: { $gte: start, $lt: end } },
            { projection: { _id: 0, expires: 0 } },
          )
          .sort({ time: -1 })
          .limit(20001)
          .toArray();
  const users: Account[] = !withUsers
    ? []
    : local
      ? sql()
          .prepare("SELECT value FROM users")
          .all()
          .map((x) => JSON.parse(String(x.value)) as Account)
      : await (
          await remote()
        ).users
          .find(
            {},
            {
              projection: {
                name: 1,
                created: 1,
                lastLogin: 1,
                operator: 1,
                verified: 1,
                googleId: 1,
                logins: 1,
                disabled: 1,
                dailyCap: 1,
                "materials.id": 1,
                "papers.file": 1,
                "questions.study.kind": 1,
                "attempts.mode": 1,
                "exams.date": 1,
              },
            },
          )
          .limit(1000)
          .toArray();
  const accounts = users.map((u: Account) => ({
    id: u._id,
    name: u.name,
    role: isOwner(u)
      ? "Owner"
      : u.operator || u._id === process.env.ADMIN_ACCOUNT_ID
        ? "Admin"
        : "Student",
    disabled: !!u.disabled,
    cap: u.dailyCap,
    created: u.created,
    last: u.lastLogin,
    verified: !!u.verified,
    google: !!u.googleId,
    returning: (u.logins?.length || 0) > 1,
    docs:
      (u.materials?.length ?? 0) +
      (u.papers || []).filter((p) => p.file).length,
    generated: (u.questions || []).filter((q) => q.study).length,
    written: (u.attempts || []).filter((t) => t.mode === "written").length,
    viva: (u.attempts || []).filter((t) => t.mode === "viva").length,
    exams: u.exams?.length ?? 0,
  }));
  const cfg = await state();
  const mailKey = "mail-budget-" + Math.floor(Date.now() / 86400000);
  const used = local
    ? Number(
        sql().prepare("SELECT count FROM usage WHERE id=?").get(mailKey)
          ?.count || 0,
      )
    : (await (await remote()).usage.findOne({ _id: mailKey }))?.count || 0;
  const today = local
    ? null
    : await (
        await remote()
      ).db
        .collection<{ _id: string; calls: number; tokens: number }>(
          "generationBudget",
        )
        .findOne({ _id: Math.floor(Date.now() / 86400000) + ":all" });
  return {
    insights: summarize(
      rows,
      start,
      end,
      accounts.filter((x) => x.role === "Student").map((x) => x.id),
    ),
    truncated: rows.length > 20000,
    accountsLimited: accounts.length === 1000,
    entries: rows
      .filter(
        (e) =>
          e.provider || !["visit", "conversion", "duration"].includes(e.target),
      )
      .slice(0, 20000),
    self: { name: a.name, factor: !!a.factor, muted: !!a.muted },
    routing: Object.fromEntries(
      ["Teach", "Prepare"].map((k) => [
        k,
        cfg.config.external ? routes(cfg.config, k, "") : [],
      ]),
    ),
    budget: { tokens: today?.tokens ?? 0, calls: today?.calls ?? 0 },
    accounts,
    mailRemaining: Math.max(0, cfg.config.emailLimit - used),
    config: cfg.config,
    history: cfg.history,
    revision: cfg.revision,
    version: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? "Unavailable",
    emailProvider: (await import("./identity")).provider() || "Unavailable",
    routerModels:
      url.searchParams.get("models") === "1" && keyFor("OpenRouter")
        ? await freeModels().catch(() => [])
        : [],
    bindings: { Groq: !!keyFor("Groq"), OpenRouter: !!keyFor("OpenRouter") },
  };
}
export async function reserveGeneration(a: Account, p: Policy, cost: number) {
  if (local) fail(403, "External requests require the production quota store.");
  await (await import("./store")).reserve("generation-minute", 8, 60000);
  const col = (await remote()).db.collection<{
    _id: string;
    calls: number;
    tokens: number;
    expires: Date;
  }>("generationBudget");
  await col.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  const day = Math.floor(Date.now() / 86400000);
  for (const [id, calls, tokens] of [
    [a._id, Math.min(a.dailyCap ?? 50, p.studentRequests), p.studentTokens],
    ["all", p.requests, p.tokens],
  ] as const) {
    if (calls < 1 || tokens < cost)
      fail(429, "Configured AI budget exhausted.");
    const key = day + ":" + id;
    await col.updateOne(
      { _id: key },
      {
        $setOnInsert: {
          calls: 0,
          tokens: 0,
          expires: new Date((day + 2) * 86400000),
        },
      },
      { upsert: true },
    );
    const updated = await col.updateOne(
      { _id: key, calls: { $lt: calls }, tokens: { $lte: tokens - cost } },
      { $inc: { calls: 1, tokens: cost } },
    );
    if (!updated.matchedCount) fail(429, "Configured AI budget exhausted.");
  }
  const slots = (await remote()).db.collection<{
    _id: string;
    lease: string;
    until: number;
  }>("generationSlots");
  const lease = randomUUID();
  for (let i = 0; i < p.concurrent; i++) {
    const id = String(i);
    await slots.updateOne(
      { _id: id },
      { $setOnInsert: { until: 0, lease: "" } },
      { upsert: true },
    );
    if (
      (
        await slots.updateOne(
          { _id: id, until: { $lte: Date.now() } },
          { $set: { lease, until: Date.now() + 60000 } },
        )
      ).matchedCount
    )
      return () => slots.deleteOne({ _id: id, lease });
  }
  fail(429, "All generation slots are occupied. Try again later.");
}
