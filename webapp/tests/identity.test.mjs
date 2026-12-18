import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { createRequire } from "node:module";
import { randomBytes, createHmac } from "node:crypto";
import ts from "typescript";
import { NextRequest } from "next/server.js";
const load = createRequire(import.meta.url),
  cache = {};
const out = [];
function lib(name) {
  if (!name.startsWith("./")) return load(name);
  if (cache[name]) return cache[name];
  const exports = (cache[name] = {});
  const js = ts.transpile(
    readFileSync(new URL("../lib/" + name + ".ts", import.meta.url), "utf8"),
    {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
      esModuleInterop: true,
    },
  );
  new Function("require", "exports", "fetch", js)(
    lib,
    exports,
    async (url, opts) => {
      assert.equal(url, "https://api.brevo.com/v3/smtp/email");
      out.push(JSON.parse(opts.body));
      return { ok: true };
    },
  );
  return exports;
}
test("isolated recovery, verification controls and TOTP replay protection", async () => {
  process.chdir(mkdtempSync(tmpdir() + "/examlens-"));
  Object.assign(process.env, {
    NODE_ENV: "test",
    EXAMLENS_LOCAL: "1",
    AUTH_SECRET: randomBytes(32).toString("hex"),
    BREVO_API_KEY: "fixture",
    EMAIL_FROM: "test@example.org",
  });
  const auth = lib("./auth"),
    id = lib("./identity"),
    db = lib("./store"),
    factor = lib("./factor");
  const email = "person@example.org",
    password = randomBytes(18).toString("hex"),
    newPass = randomBytes(20).toString("hex");
  const login = { email, password },
    req = new NextRequest("https://example.org/api/auth/forgot");
  const initial = await auth.authenticate("register", {
    ...login,
    name: "Test",
  });
  const token = initial.cookies.get("examlens-session").value;
  const run = (op, more = {}) => id.recovery(req, op, { email, ...more });
  const read = () => db.readUser({ email });
  await run("forgot");
  await run("forgot");
  assert.equal(out.length, 1);
  const code = out[0].textContent.split("\n")[2];
  assert.ok(!JSON.stringify(await read()).includes('"' + code + '"'));
  for (let i = 0; i < 5; i++)
    await assert.rejects(
      run("verify", { code: code === "123456" ? "234567" : "123456" }),
    );
  await assert.rejects(run("verify", { code }));
  const a = await read();
  a.challenge.tries = 0;
  a.challenge.until = 0;
  await db.save(a);
  await assert.rejects(run("verify", { code }));
  const b = await read();
  b.challenge.sent = 0;
  await db.save(b);
  await run("forgot");
  const second = out[1].textContent.split("\n")[2];
  const r = await run("verify", { code: second });
  await assert.rejects(run("verify", { code: second }));
  req.cookies.set("el-reset", r.cookies.get("el-reset").value);
  await run("reset", { password: newPass, confirm: newPass });
  await assert.rejects(run("reset", { password: newPass, confirm: newPass }));
  await assert.rejects(auth.fromSession(token));
  await assert.rejects(auth.authenticate("login", login));
  assert.equal(
    (await auth.authenticate("login", { email, password: newPass })).status,
    200,
  );
  assert.equal(out.length, 3);
  const staff = await read();
  process.env.ADMIN_ACCOUNT_ID = staff._id;
  await run("forgot");
  assert.equal(out.length, 3);
  const { setup } = await factor.factor(staff, {
    op: "begin",
    password: newPass,
  });
  const key = Buffer.from(
    [...setup]
      .map((c) =>
        "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"
          .indexOf(c)
          .toString(2)
          .padStart(5, "0"),
      )
      .join("")
      .match(/.{8}/g)
      .map((s) => parseInt(s, 2)),
  );
  const bytes = Buffer.alloc(8);
  bytes.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const hash = createHmac("sha1", key).update(bytes).digest(),
    pin = String(
      (hash.readUInt32BE(hash[19] & 15) & 0x7fffffff) % 1000000,
    ).padStart(6, "0");
  const { codes } = await factor.factor(staff, { op: "finish", code: pin });
  await assert.rejects(factor.checkFactor(staff, pin));
  await factor.checkFactor(staff, codes[0]);
  await assert.rejects(factor.checkFactor(staff, codes[0]));
});
test("feedback consent, duplicate rejection, student isolation, moderation and notifications", async () => {
  const { submitReview, reviewAdmin, reviews, testimonials } = lib("./reviews"),
    auth = lib("./auth"),
    db = lib("./store");
  const req = new NextRequest("https://example.org/api/reviews");
  const form = {
    page: "/",
    rating: 4,
    text: "Synthetic feedback check",
    category: "Overall experience",
  };
  const { id } = await submitReview(req, form);
  await assert.rejects(submitReview(req, form));
  await assert.rejects(
    submitReview(req, { ...form, text: "<script>code</script>" }),
  );
  const owner = auth.newAccount("Owner", "owner@example.org", ""),
    student = auth.newAccount("Student", "student@example.org", "");
  process.env.OWNER_ACCOUNT_ID = owner._id;
  const change = {
    id,
    op: "update",
    version: 0,
    approved: true,
    state: "Reviewed",
  };
  await assert.rejects(reviewAdmin(student, change));
  await assert.rejects(reviewAdmin(owner, change));
  const r = await submitReview(req, {
    ...form,
    text: "Synthetic permission check",
    consent: true,
  });
  await reviewAdmin(owner, { ...change, id: r.id });
  assert.deepEqual(await testimonials(), ["Synthetic permission check"]);
  student.questions = [{ id: "mine", reference: "First draft" }];
  await db.addUser(student);
  const d = {
    category: "Incorrect reference answer",
    page: "/questions",
    text: "",
    question: "mine",
  };
  await assert.rejects(submitReview(req, d, owner));
  const report = await submitReview(req, d, student);
  await reviewAdmin(owner, {
    ...change,
    id: report.id,
    approved: false,
    reference: "Reviewed answer",
    state: "Resolved",
  });
  const saved = await db.readUser({ _id: student._id });
  assert.equal(saved.questions[0].reference, "Reviewed answer");
  assert.equal(saved.notices.length, 1);
  assert.equal((await reviews()).length, 3);
});
test("deterministic unit, number, formula and polarity checks", () => {
  const { safeguards: s } = lib("./safeguards");
  assert.equal(s("12.0 ms", "12 ms").review, false);
  for (const [x, y] of [
    ["12 ms", "12 s"],
    ["4", "5"],
    ["v = d/t", "v = dt"],
    ["A queue uses FIFO", "A queue does not use FIFO"],
  ])
    assert.equal(s(x, y).review, true);
});
