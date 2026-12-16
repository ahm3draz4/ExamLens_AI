import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";

const base = process.env.TEST_ORIGIN || "http://127.0.0.1:3155";
if (!/^http:\/\/(127\.0\.0\.1|localhost):[0-9]+$/.test(base))
  throw Error("Use a disposable local test environment.");
const random = () => randomUUID() + "@example.test";
const pw = () => randomBytes(20).toString("hex");
function client() {
  let cookie = "";
  return async (method, path, body, status = 200, headers = {}) => {
    const r = await fetch(base + "/api/" + path, {
      method,
      headers: {
        cookie,
        ...(body instanceof FormData
          ? {}
          : { "content-type": "application/json" }),
        ...headers,
      },
      body:
        body instanceof FormData
          ? body
          : typeof body === "string"
            ? body
            : JSON.stringify(body),
    });
    assert.equal(
      r.status,
      status,
      method + " " + path + " expected " + status + ", got " + r.status,
    );
    assert.match(r.headers.get("cache-control") || "", /no-store/);
    if (r.headers.has("set-cookie")) {
      const raw = r.headers.get("set-cookie");
      assert.ok(/httponly/i.test(raw) && /samesite=lax/i.test(raw));
      cookie = raw.split(";")[0];
    }
    if (r.headers.get("content-type") === "application/pdf")
      return r.arrayBuffer();
    const data = await r.json();
    assert.ok(!Object.hasOwn(data, "stack"));
    return data;
  };
}
const signup = () => ({ name: "API test", email: random(), password: pw() });
test("Authentication, malformed requests, rate limits, and logout", async () => {
  const call = client();
  await call("GET", "profile", undefined, 401);
  await call("POST", "auth/register", "{", 400);
  const user = signup();
  await call("POST", "auth/register", user, 403, {
    origin: "https://example.test",
  });
  await call("POST", "auth/register", { ...user, password: "short" }, 400);
  const { user: safe } = await call("POST", "auth/register", user, 201);
  assert.ok(!safe.passwordHash && !safe.session && !safe.password);
  await call("POST", "auth/register", user, 409);
  await call("PATCH", "profile", { name: "Changed", speak: true });
  await call("POST", "auth/logout", {});
  await call("GET", "stats", undefined, 401);
  await call("POST", "auth/login", { ...user, password: pw() }, 401);
  await call("POST", "auth/login", user);
  const updated = await call("GET", "profile");
  assert.equal(updated.user.name, "Changed");
  assert.equal(updated.user.speak, true);
  await call("POST", "auth/logout", {});
  const other = signup();
  for (let i = 0; i < 12; i++) await call("POST", "auth/login", other, 401);
  await call("POST", "auth/login", other, 429);
});
test("Subject CRUD, two-account isolation, input validation and persistence", async () => {
  const a = client(),
    b = client();
  const user = signup();
  await a("POST", "auth/register", user, 201);
  await b("POST", "auth/register", signup(), 201);
  await a("POST", "subjects", { name: "" }, 400);
  const { subject } = await a("POST", "subjects", { name: "Networks" }, 201);
  const path = "subjects/" + subject.id;
  await b("GET", path, undefined, 404);
  await b("PATCH", path, { name: "Other" }, 404);
  await b("DELETE", path, undefined, 404);
  await b(
    "POST",
    "papers",
    { subjectId: subject.id, title: "Paper", text: "Testing?" },
    404,
  );
  await b("POST", "viva/start", { subjectId: subject.id }, 404);
  await a("PATCH", path, { name: "Computer Networks" });
  await a("POST", "auth/logout", {});
  await a("POST", "auth/login", user);
  assert.equal((await a("GET", path)).subject.name, "Computer Networks");
  assert.equal((await b("GET", "stats")).subjects.length, 0);
  const form = new FormData();
  form.set("subjectId", subject.id);
  form.set("title", "Paper");
  form.set(
    "file",
    new Blob(["invalid"], { type: "application/pdf" }),
    "fake.pdf",
  );
  await a("POST", "papers", form, 415);
  form.set(
    "file",
    new Blob([new Uint8Array(4000001)], { type: "application/pdf" }),
    "big.pdf",
  );
  await a("POST", "papers", form, 413);
  await a("POST", "transcribe", form, 413);
  await a(
    "POST",
    "grade",
    { questionId: "bank-1", answer: "", mode: "written" },
    400,
  );
  await a(
    "POST",
    "grade",
    { questionId: "absent", answer: "hello", mode: "written" },
    404,
  );
  const { question } = await a("POST", "viva/start", {});
  assert.ok(question.reference);
  const next = await a("POST", "viva/next", { exclude: [question.id] });
  assert.notEqual(next.question.id, question.id);
  await a("DELETE", path);
  await a("GET", path, undefined, 404);
});
test(
  "Real models, private paper analysis, grading and feedback",
  { skip: process.env.TEST_INFERENCE !== "1" },
  async () => {
    const a = client(),
      b = client();
    await a("POST", "auth/register", signup(), 201);
    await b("POST", "auth/register", signup(), 201);
    const { subject } = await a(
      "POST",
      "subjects",
      { name: "Computer Networks" },
      201,
    );
    const { paper, questions } = await a(
      "POST",
      "papers",
      {
        title: "Quiz",
        subjectId: subject.id,
        text: "1. What does TCP provide to applications?\n2. What does TCP provide to applications?",
      },
      201,
    );
    assert.equal(questions.length, 2);
    const q = questions[0];
    assert.ok(q.modelVersion && q.similarIds.includes(questions[1].id));
    await b("GET", "papers/" + paper.id, undefined, 404);
    await b("GET", "papers/" + paper.id + "/file", undefined, 404);
    await b("PATCH", "questions/" + q.id, { text: "Forbidden" }, 404);
    await b("POST", "analyze", { paperId: paper.id }, 404);
    await b("DELETE", "papers/" + paper.id, undefined, 404);
    const input = {
      questionId: q.id,
      mode: "viva",
      answer:
        "TCP provides a reliable, ordered byte stream between applications.",
    };
    await a("POST", "grade", input, 422);
    await a("PATCH", "questions/" + q.id, { reference: input.answer });
    await b("POST", "grade", input, 404);
    const { attempt } = await a("POST", "grade", input, 201);
    assert.ok(attempt.modelVersion && attempt.feedback);
    await b("POST", "feedback", { attemptId: attempt.id, helpful: true }, 404);
    await a("POST", "feedback", { attemptId: attempt.id, helpful: true });
    assert.equal((await b("GET", "history")).total, 0);
    assert.equal((await a("GET", "history")).total, 1);
    await a("DELETE", "papers/" + paper.id);
    assert.equal((await a("GET", "history")).total, 0);
  },
);
