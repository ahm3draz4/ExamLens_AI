// Isolated adapter contracts. No real provider calls, billing or MongoDB.
import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";

const load = createRequire(import.meta.url);
function moduleUnderTest(name, deps, globals = {}) {
  const source = readFileSync(
    new URL("../lib/" + name + ".ts", import.meta.url),
    "utf8",
  );
  const exports = {};
  runInNewContext(
    ts.transpile(source, {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    }),
    {
      exports,
      require: (id) => deps[id] ?? load(id),
      Buffer,
      AbortSignal,
      ...globals,
    },
  );
  return exports;
}
function setup() {
  const env = {
    GROQ_API_KEY: "gsk_fixture",
    GROQ_FREE_CONFIRMED: "true",
    OPENROUTER_API_KEY: "fixture",
  };
  const policy = {
    ...moduleUnderTest("policy", {}).initial,
    external: true,
    routerModel: "example/teaching:free",
  };
  const calls = [],
    events = [];
  let denied = false;
  const globals = {
    process: { env },
    fetch: async (url, opts) => {
      if (url.endsWith("/models"))
        return {
          ok: true,
          json: async () => ({
            data: [
              {
                id: "example/teaching:free",
                pricing: { prompt: "0", completion: "0" },
              },
              {
                id: "example/paid:free",
                pricing: { prompt: "0", completion: "1" },
              },
              {
                id: "example/hidden:free",
                pricing: { prompt: "0", completion: "0", request: "0.1" },
              },
              {
                id: "example/other",
                pricing: { prompt: "0", completion: "0" },
              },
            ],
          }),
        };
      const body = JSON.parse(opts.body);
      calls.push({ url, body });
      const evidence = url.includes("groq.com")
        ? "Unsupported quote"
        : JSON.parse(body.messages[1].content).evidence[0];
      return {
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  answer: "5 m/s",
                  questions: [],
                  evidence,
                }),
              },
            },
          ],
          usage: { prompt_tokens: 17, completion_tokens: 9 },
        }),
      };
    },
  };
  const core = moduleUnderTest("core", {}, globals);
  const providers = moduleUnderTest("providers", {}, globals);
  const { teach } = moduleUnderTest(
    "professor",
    {
      "./auth": { isOwner: () => true },
      "./core": core,
      "./notes": moduleUnderTest("notes", {}),
      "./providers": providers,
      "./control": {
        available: () => {},
        record: async (e) => events.push(e),
        reserveGeneration: async () => {
          if (denied) core.fail(429, "quota");
          return async () => {};
        },
      },
    },
    globals,
  );
  const ask = (consent, query = "Find speed") =>
    teach(
      {
        _id: "private-student-id",
        materials: [
          {
            id: "a",
            name: "Synthetic",
            subjectId: "b",
            pages: ["Speed equals distance divided by time."],
          },
        ],
      },
      policy,
      {
        material: "a",
        action: "Ask",
        query,
        level: "Beginner",
        consent,
      },
    );
  return {
    ask,
    env,
    calls,
    events,
    policy,
    providers,
    deny: () => {
      denied = true;
    },
  };
}
test("consent, citation rejection, fallback, token counts, cache and rate limits", async () => {
  const { ask, calls, events, deny, policy } = setup();
  assert.equal((await ask(false)).provider, "Local retrieval");
  assert.equal(calls.length, 0);
  assert.equal((await ask(true)).provider, "OpenRouter");
  assert.equal(events[0].result, "invalid or unavailable");
  assert.equal(events[1].fallback, true);
  assert.equal(events[1].input, 17);
  assert.equal(events[1].output, 9);
  assert.equal(JSON.stringify(calls).includes("private-student-id"), false);
  const rule = calls[1].body.provider;
  assert.equal(rule.allow_fallbacks, false);
  assert.equal(rule.data_collection, "deny");
  assert.ok(Object.values(rule.max_price).every((v) => v === 0));
  policy.primary = "OpenRouter";
  await ask(true);
  assert.ok(events.at(-1).cache);
  deny();
  assert.equal(
    (await ask(true, "Other speed request")).provider,
    "Local retrieval",
  );
  assert.equal(events.at(-1).result, "HTTP 429");
  assert.equal(calls.length, 2);
});
test("paid, unknown and misleading free names are rejected before inference", async () => {
  const { providers, policy, calls } = setup();
  for (const id of [
    "example/paid:free",
    "example/other",
    "example/hidden:free",
    "unknown/x:free",
  ]) {
    await assert.rejects(providers.complete("OpenRouter", id, "", "", policy));
  }
  assert.equal(calls.length, 0);
});
test("free Groq only, task selection and saved shutdown", async () => {
  const { providers, env, policy } = setup();
  delete env.OPENROUTER_API_KEY;
  assert.equal(
    providers.routes(policy, "Prepare", "deadlock")[0].model,
    policy.quickModel,
  );
  assert.equal(
    providers.routes(policy, "Ask", "Calculate speed")[0].model,
    policy.groqModel,
  );
  assert.equal(
    providers.routes(policy, "Grade", "queue")[1].model,
    policy.quickModel,
  );
  const globals = { process: { env } };
  let saved = null;
  const { settings } = moduleUnderTest(
    "control",
    {
      "./auth": {},
      "./core": { local: false },
      "./providers": providers,
      "./insights": moduleUnderTest("insights", {}),
      "./policy": moduleUnderTest("policy", {}),
      "./store": {
        remote: async () => ({
          db: { collection: () => ({ findOne: async () => saved }) },
        }),
      },
    },
    globals,
  );
  assert.equal((await settings()).external, false);
  env.GROQ_VERIFIED_MODEL = policy.groqModel;
  assert.equal((await settings()).external, true);
  saved = { config: { ...policy, external: false }, history: [], revision: 1 };
  assert.equal((await settings()).external, false);
  env.GROQ_FREE_CONFIRMED = "false";
  assert.equal(providers.routes(policy, "Teach", "topic").length, 0);
});

test("StudyLens selects new questions and excludes previously saved text", async () => {
  const { study } = moduleUnderTest("study", {
    "./core": moduleUnderTest("core", {}, { process: { env: {} } }),
    "./notes": moduleUnderTest("notes", {}),
    "./store": { reserve() {}, save() {} },
    "./identity": { notify() {} },
    "./control": { settings: () => ({ questions: 10 }), available() {} },
    "./ai": {
      classify: (rows) => ({ items: rows.map(() => ({ unsupported: true })) }),
    },
    "./storage": {},
    "./site": {},
    "./request": {},
  });
  const learner = {
    questions: [],
    materials: [
      {
        id: "guide",
        name: "Structures.pdf",
        subjectId: "cs",
        pages: [
          "A stack is a last-in first-out structure. A queue is a first-in first-out structure.",
        ],
      },
    ],
  };
  const generate = () =>
    study(learner, "POST", "guide", () => ({
      op: "generate",
      types: ["Definition"],
      level: "Easy",
      chapter: "",
      count: 1,
    }));
  assert.equal((await generate()).count, 1);
  assert.equal((await generate()).count, 1);
  assert.equal(new Set(learner.questions.map((q) => q.text)).size, 2);
  await assert.rejects(generate, { status: 422 });
});
test("analytics separates sessions, browsers, conversion, activity and unavailable measurements", () => {
  const { summarize } = moduleUnderTest("insights", {});
  const hit = {
    time: 20,
    actor: "a",
    browser: "b",
    target: "visit",
    action: "/",
    result: "small direct",
  };
  const rows = [
    hit,
    { ...hit, actor: "c" },
    { ...hit, time: 50, browser: "ignored" },
    { ...hit, target: "conversion", actor: "b" },
    { ...hit, target: "duration", ms: 1500 },
    { ...hit, target: "learning", action: "Generated questions", count: 6 },
  ];
  const v = summarize(rows, 10, 50, ["a"]);
  assert.equal(v.views, 2);
  assert.equal(v.visitors, 1);
  assert.equal(v.returning, 1);
  assert.equal(v.seconds, 1.5);
  assert.equal(v.active, 1);
  assert.equal(v.generated, 6);
  assert.equal(v.conversion, 100);
  assert.equal(summarize([], 10, 50, []).conversion, null);
  assert.equal(
    summarize([{ ...hit, browser: undefined }], 10, 50, []).visitors,
    null,
  );
});
