import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { categories, problems, states } from "./categories";
import { local, Account, byId, fail } from "./core";
import { current, digest, isOwner } from "./auth";
import { ip, notify } from "./identity";
import { record } from "./control";
import { readUser, remote, reserve, save, sqlite } from "./store";
const plain = (len: number) =>
  z
    .string()
    .trim()
    .max(len)
    .regex(/^[^<>\u0000-\u0008]*$/);
const common = {
  page: z.string().regex(/^\/[a-z-]{0,30}$/),
  trap: z.literal("").default(""),
  test: z.boolean().default(false),
};
const feedback = z.object({
  ...common,
  category: z.enum(categories),
  rating: z.number().int().min(1).max(5),
  text: plain(1500).min(5),
  suggestion: plain(500).default(""),
  email: z.union([z.literal(""), z.string().email().max(254)]).default(""),
  contact: z.boolean().default(false),
  consent: z.boolean().default(false),
});
const academic = z.object({
  ...common,
  category: z.enum(problems),
  text: plain(1500),
  question: z.string().max(80),
  attempt: z.uuid().optional(),
});
export type Review = {
  _id: string;
  actor?: string;
  time: number;
  version: number;
  state: (typeof states)[number];
  notes: string;
  approved: boolean;
  data: z.infer<typeof feedback> | z.infer<typeof academic>;
};
function db() {
  const sql = sqlite();
  sql.exec(
    "CREATE TABLE IF NOT EXISTS reviews(id TEXT PRIMARY KEY,version INTEGER,value TEXT)",
  );
  return sql;
}
async function collection() {
  const c = (await remote()).db.collection<Review>("reviews");
  await c.createIndex({ time: -1 });
  return c;
}
export async function reviews(publicOnly = false) {
  const rows: Review[] = local
    ? db()
        .prepare("SELECT value FROM reviews ORDER BY rowid DESC")
        .all()
        .map((r) => JSON.parse(String(r.value)))
    : await (
        await collection()
      )
        .find(
          publicOnly
            ? { approved: true, "data.consent": true, "data.test": false }
            : {},
        )
        .sort({ time: -1 })
        .limit(publicOnly ? 6 : 1000)
        .toArray();
  return rows;
}
export async function testimonials() {
  return (await reviews(true))
    .filter(
      (r) =>
        r.approved &&
        !r.data.test &&
        r.state !== "Archived" &&
        "consent" in r.data &&
        r.data.consent,
    )
    .slice(0, 6)
    .map((r) => r.data.text);
}
export async function submitReview(
  req: NextRequest,
  raw: unknown,
  student?: Account,
) {
  const data = student ? academic.parse(raw) : feedback.parse(raw);
  const actor = student ?? (await current(req).catch(() => null));
  await reserve("visitor:" + ip(req), 12, 900000);
  if (actor) await reserve("reviews:" + actor._id, 20);
  if ("question" in data && student) {
    if (data.attempt) {
      const a = byId(student.attempts, data.attempt);
      if (a.questionId !== data.question) fail(400, "Mismatched attempt.");
    } else byId(student.questions, data.question);
  }
  if ("contact" in data && data.contact && !data.email)
    fail(400, "Include your email to request contact.");
  if (/(https?:\/\/.*){3}/i.test(data.text) || /(.)\1{14}/.test(data.text))
    fail(400, "Please remove repeated text or links.");
  await reserve(
    "duplicate:" +
      digest(
        (actor?._id || ip(req)) +
          data.category +
          data.text +
          ("question" in data ? data.question : ""),
      ),
    1,
    60000,
  );
  const row: Review = {
    _id: randomUUID(),
    ...(actor ? { actor: actor._id } : {}),
    data,
    state: "New",
    notes: "",
    approved: false,
    version: 0,
    time: Date.now(),
  };
  if (local)
    db()
      .prepare("INSERT INTO reviews VALUES(?,?,?)")
      .run(row._id, 0, JSON.stringify(row));
  else await (await collection()).insertOne(row);
  if (data.test) {
    const persisted = await find(row._id);
    if (
      persisted.data.text !== data.text ||
      (persisted.actor ?? undefined) !== row.actor
    )
      fail(503, "Could not verify receipt.");
    return { id: row._id, persisted: true, signedIn: !!row.actor };
  }
  return { id: row._id };
}
async function find(id: string): Promise<Review> {
  const r = local
    ? JSON.parse(
        String(
          db().prepare("SELECT value FROM reviews WHERE id=?").get(id)?.value ||
            "null",
        ),
      )
    : await (await collection()).findOne({ _id: id });
  return r ?? fail(404, "Report unavailable.");
}
export async function reviewAdmin(a: Account, raw: unknown) {
  if (!isOwner(a)) fail(403, "Owner only.");
  const { id, version, state, notes, approved, reply, reference, grade, op } = z
    .object({
      id: z.uuid(),
      version: z.number().int(),
      op: z.enum(["read", "update"]),
      state: z.enum(states).optional(),
      notes: plain(1200).default(""),
      approved: z.boolean().default(false),
      reply: plain(500).default(""),
      reference: plain(4000).default(""),
      grade: z.enum(["correct", "incorrect", "partial", ""]).default(""),
    })
    .parse(raw);
  const r = await find(id);
  if (r.version !== version) fail(409, "Report changed. Reload.");
  const target = r.actor ? await readUser({ _id: r.actor }) : null;
  const data = r.data;
  const q =
    "question" in data
      ? target?.questions.find((q) => q.id === data.question)
      : undefined;
  const t =
    "attempt" in data
      ? target?.attempts.find((t) => t.id === data.attempt)
      : undefined;
  if (op === "read")
    return {
      question: q?.text || t?.question,
      reference: q?.reference || t?.reference,
      response: t?.answer,
      grade: t?.label,
      editable: !!q,
    };
  if (!state) fail(400, "Choose a status.");
  if (
    approved &&
    (!("consent" in data) ||
      !data.consent ||
      data.test ||
      state === "Archived" ||
      /@|https?:\/\/|\d{7}/i.test(data.text))
  )
    fail(
      400,
      "Publication requires consent and text free of contact information.",
    );
  if ((reference && !q) || (grade && !t))
    fail(400, "Record no longer available.");
  if (
    reference &&
    q?.study?.choices.length &&
    !q.study.choices.includes(reference)
  )
    fail(400, "Choose an existing option.");
  const action = grade
    ? "grade review"
    : reference
      ? "reference correction"
      : approved
        ? "testimonial"
        : "review";
  const audit = { actor: a._id, action, target: r._id };
  await record({ ...audit, result: "requested" });
  if (
    target &&
    (reply || grade || reference || (state === "Resolved" && r.state !== state))
  ) {
    if (q && reference) {
      q.reference = reference;
      q.modelVersion = "human-reviewed";
      q.confidence = null;
    }
    if (t && grade) {
      t.label = grade;
      t.modelVersion = "human-reviewed";
      t.review = false;
      t.confidence = null;
      t.feedback = "Reviewer decision. " + reply;
    }
    notify(
      target,
      reply || "Reviewed · " + data.category,
      t ? "history" : q ? "questions" : "dashboard",
    );
    await save(target);
  }
  Object.assign(r, { notes, state, approved, version: version + 1 });
  const ok = local
    ? db()
        .prepare(
          "UPDATE reviews SET version=?,value=? WHERE id=? AND version=?",
        )
        .run(r.version, JSON.stringify(r), id, version).changes
    : (await (await collection()).replaceOne({ _id: id, version }, r))
        .matchedCount;
  await record({ ...audit, result: ok ? "success" : "conflict" });
  if (!ok) fail(409, "Refresh reports.");
  return { ok: true };
}
