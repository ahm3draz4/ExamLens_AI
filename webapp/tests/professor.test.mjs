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
test("consent, evidence rejection, failover, reported usage, cache and quota refusal", async () => {
  const env = {
    GEMINI_API_KEY: "fixture",
    GROQ_API_KEY: "fixture",
    GEMINI_FREE_CONFIRMED: "true",
    GROQ_FREE_CONFIRMED: "true",
  };
  const core = moduleUnderTest("core", {}, { process: { env } });
  const events = [],
    calls = [];
  let denied = false,
    releases = 0;
  const { teach } = moduleUnderTest(
    "professor",
    {
      "./core": core,
      "./notes": {},
      "./auth": { isOwner: () => true },
      "./control": {
        available: () => {},
        record: async (e) => events.push(e),
        reserveGeneration: async () => {
          if (denied) core.fail(429, "quota");
          return async () => {
            releases++;
          };
        },
      },
    },
    {
      process: { env },
      fetch: async (url, options) => {
        calls.push(url);
        const answer = {
          answer: "5 metres per second",
          questions: [],
          evidence: "Unsupported quotation",
        };
        if (url.includes("googleapis"))
          return {
            ok: true,
            json: async () => ({
              candidates: [
                { content: { parts: [{ text: JSON.stringify(answer) }] } },
              ],
            }),
          };
        answer.evidence = JSON.parse(
          JSON.parse(options.body).messages[1].content,
        ).evidence[0];
        return {
          ok: true,
          json: async () => ({
            usage: { prompt_tokens: 17, completion_tokens: 9 },
            choices: [{ message: { content: JSON.stringify(answer) } }],
          }),
        };
      },
    },
  );
  const policy = {
    external: true,
    primary: "Gemini",
    gemini: true,
    groq: true,
    geminiModel: "a",
    groqModel: "b",
    input: 6000,
    output: 800,
    fallback: true,
    timeout: 2,
  };
  const ask = (consent, query = "Find speed") =>
    teach({ _id: "fixture" }, policy, {
      material: "",
      probe: true,
      action: "Ask",
      query,
      level: "Beginner",
      consent,
    });
  assert.equal((await ask(false)).provider, "Local retrieval");
  assert.equal(calls.length, 0);
  assert.equal((await ask(true)).provider, "Groq");
  assert.equal(events[0].result, "invalid or unavailable");
  assert.equal(events[1].input, 17);
  assert.equal(events[1].output, 9);
  assert.equal(releases, 2);
  policy.gemini = false;
  await ask(true);
  assert.equal(events.at(-1).cache, true);
  denied = true;
  assert.equal(
    (await ask(true, "Calculate speed")).provider,
    "Local retrieval",
  );
  assert.equal(events.at(-1).result, "HTTP 429");
  assert.equal(calls.length, 2);
});
