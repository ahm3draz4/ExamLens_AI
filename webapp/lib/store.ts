import { mkdirSync } from "node:fs";
import type { DatabaseSync } from "node:sqlite";
import mongoose from "mongoose";
import { Account, fail, local, requireSetting } from "./core";

// One bounded aggregate per learner. Updates use compare-and-swap so concurrent
// grading, paper edits and sign-out cannot silently overwrite one another.
const globals = globalThis as typeof globalThis & {
  examlensMongo?: Promise<ReturnType<typeof collections>>;
  examlensSql?: DatabaseSync;
};
function collections(db: NonNullable<typeof mongoose.connection.db>) {
  return {
    db,
    users: db.collection<Account>("users"),
    usage: db.collection<{ _id: string; expires: Date; count: number }>(
      "usage",
    ),
  };
}
export async function remote() {
  globals.examlensMongo ??= (async () => {
    const conn = await mongoose.connect(requireSetting("MONGODB_URI"), {
      bufferCommands: false,
      dbName: "examlens",
      tls: true,
      maxPoolSize: 5,
      serverSelectionTimeoutMS: 6000,
    });
    const db = collections(conn.connection.db!);
    await Promise.all([
      db.users.createIndex({ email: 1 }, { unique: true }),
      db.usage.createIndex({ expires: 1 }, { expireAfterSeconds: 0 }),
    ]);
    return db;
  })().catch((e) => {
    globals.examlensMongo = undefined;
    const reason = String(e);
    // Only fixed diagnostic categories may enter platform logs.
    const category = [
      "authentication failed",
      "bad auth",
      "not authorized",
      "querySrv",
      "replica set",
      "ENOTFOUND",
      "EAI_AGAIN",
      "timeout",
      "tls",
      "ssl",
      "certificate",
      "invalid",
      "URI",
      "IP",
      "connect",
      "closed",
      "refused",
      "index",
      "duplicate",
      "options",
    ].find((tag) => reason.toLowerCase().includes(tag.toLowerCase()));
    console.warn("Database unavailable", category || "other");
    fail(503, "Database unavailable. Please retry later.");
  });
  return globals.examlensMongo;
}

export function sqlite() {
  if (!local) fail(503, "Local storage is disabled.");
  if (globals.examlensSql) return globals.examlensSql;
  mkdirSync(".local-data", { recursive: true, mode: 0o700 });
  const { DatabaseSync } = process.getBuiltinModule(
    "node:sqlite",
  ) as typeof import("node:sqlite");
  const db = new DatabaseSync(".local-data/test.sqlite");
  db.exec(
    "PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,email TEXT UNIQUE,revision INTEGER,value TEXT); CREATE TABLE IF NOT EXISTS usage(id TEXT PRIMARY KEY,count INTEGER,expiry INTEGER)",
  );
  globals.examlensSql = db;
  return db;
}
export async function readUser(q: { email: string } | { _id: string }) {
  if (!local) return (await remote()).users.findOne(q);
  const row =
    "email" in q
      ? sqlite().prepare("SELECT value FROM users WHERE email=?").get(q.email)
      : sqlite().prepare("SELECT value FROM users WHERE id=?").get(q._id);
  return row ? (JSON.parse(String(row.value)) as Account) : null;
}
export async function addUser(user: Account) {
  const dup = () =>
    fail(409, "That email is already registered. Try logging in.");
  if (local) {
    if (
      !sqlite()
        .prepare("INSERT OR IGNORE INTO users VALUES (?,?,?,?)")
        .run(user._id, user.email, user.revision, JSON.stringify(user)).changes
    )
      dup();
  } else {
    try {
      await (await remote()).users.insertOne(user);
    } catch (err) {
      if ((err as { code: number }).code === 11000) dup();
      throw err;
    }
  }
}

export async function save(user: Account) {
  const previous = user.revision++;
  const data = JSON.stringify(user);
  if (Buffer.byteLength(data) > 2 * 1024 * 1024)
    fail(413, "Workspace full. Remove an old paper to continue.");
  const changed = local
    ? sqlite()
        .prepare(
          "UPDATE users SET value=?,revision=? WHERE id=? AND revision=?",
        )
        .run(data, user.revision, user._id, previous).changes
    : (
        await (
          await remote()
        ).users.replaceOne({ _id: user._id, revision: previous }, user)
      ).matchedCount;
  if (!changed) fail(409, "Your workspace changed. Refresh and retry.");
}

export async function reserve(
  subject: string,
  limit = 50,
  windowMs = 86400000,
) {
  const bucket = Math.floor(Date.now() / windowMs);
  const key = subject + "-" + bucket;
  const expiry = (bucket + 1) * windowMs;
  let n: number;
  if (local) {
    const db = sqlite();
    db.prepare("DELETE FROM usage WHERE expiry < ?").run(Date.now());
    const row = db
      .prepare(
        "INSERT INTO usage VALUES (?,1,?) ON CONFLICT(id) DO UPDATE SET count=count+1 RETURNING count",
      )
      .get(key, expiry);
    n = Number(row?.count);
  } else {
    const row = await (
      await remote()
    ).usage.findOneAndUpdate(
      { _id: key },
      { $inc: { count: 1 }, $setOnInsert: { expires: new Date(expiry) } },
      { upsert: true, returnDocument: "after" },
    );
    n = row?.count ?? Infinity;
  }
  if (n > limit)
    fail(
      429,
      windowMs === 86400000
        ? "Daily AI limit reached. Try again tomorrow."
        : "Too many attempts. Try again in 15 minutes.",
    );
}

// Return only anonymous totals. Never send a roster, answers or contact data.
export async function usageSummary() {
  const summary = {
    users: 0,
    subjects: 0,
    papers: 0,
    answers: 0,
    reviews: 0,
    helpful: 0,
    flagged: 0,
  };
  if (local) {
    for (const { value } of sqlite()
      .prepare("SELECT value FROM users")
      .iterate()) {
      const a: Account = JSON.parse(String(value));
      summary.users++;
      summary.subjects += a.subjects.length;
      summary.papers += a.papers.length;
      summary.answers += a.attempts.length;
      for (const attempt of a.attempts) {
        if (attempt.review) summary.reviews++;
        if (attempt.rating)
          summary[attempt.rating.helpful ? "helpful" : "flagged"]++;
      }
    }
    return summary;
  }
  const count = (field: string) => ({ $sum: { $size: "$" + field } });
  const matching = (field: string, value: boolean) => ({
    $sum: {
      $size: {
        $filter: {
          input: "$attempts",
          as: "a",
          cond: { $eq: ["$$a." + field, value] },
        },
      },
    },
  });
  return (
    (await (
      await remote()
    ).users
      .aggregate([
        {
          $group: {
            _id: null,
            users: { $sum: 1 },
            subjects: count("subjects"),
            papers: count("papers"),
            answers: count("attempts"),
            reviews: matching("review", true),
            helpful: matching("rating.helpful", true),
            flagged: matching("rating.helpful", false),
          },
        },
        { $project: { _id: 0 } },
      ])
      .next()) ?? summary
  );
}
export async function sharedQuestions() {
  const id = process.env.ADMIN_ACCOUNT_ID;
  if (!id) return [];
  if (local) return (await readUser({ _id: id }))?.published ?? [];
  return (
    (
      await (
        await remote()
      ).users.findOne({ _id: id }, { projection: { published: 1 } })
    )?.published ?? []
  );
}

export async function publicSite() {
  const id = process.env.ADMIN_ACCOUNT_ID;
  if (!id) return;
  if (local) return (await readUser({ _id: id }))?.site;
  return (
    await (
      await remote()
    ).users.findOne({ _id: id }, { projection: { site: 1 } })
  )?.site;
}
// Return metadata only. Never expose study pages, private answers or file URLs.
export async function roster(page: number) {
  const list = local
    ? sqlite()
        .prepare("SELECT value FROM users ORDER BY id LIMIT 51 OFFSET ?")
        .all(page * 50)
        .map((x) => JSON.parse(String(x.value)) as Account)
    : await (
        await remote()
      ).users
        .find(
          {},
          {
            projection: {
              name: 1,
              disabled: 1,
              issues: 1,
              "materials.id": 1,
              "materials.blocked": 1,
              "questions.study.kind": 1,
              "questions.paperId": 1,
            },
          },
        )
        .sort({ _id: 1 })
        .skip(page * 50)
        .limit(51)
        .toArray();
  return {
    more: list.length > 50,
    users: list
      .slice(0, 50)
      .filter((a) => a._id !== process.env.ADMIN_ACCOUNT_ID)
      .map((a) => ({
        id: a._id,
        name: a.name,
        disabled: !!a.disabled,
        issues: a.issues ?? [],
        materials: (a.materials ?? []).map((m) => ({
          id: m.id,
          blocked: !!m.blocked,
          count: a.questions.filter((q) => q.paperId === m.id).length,
        })),
      })),
  };
}
