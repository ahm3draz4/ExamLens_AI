// Explicit single-request preflight, synthetic evidence only. No real accounts.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";
let cause;
async function probeFetch(url, options) {
  const response = await fetch(url, options);
  if (response.status === 403) {
    const body = await response
      .clone()
      .json()
      .catch(() => null);
    if (
      /free tier is not available for this project/i.test(
        body?.error?.message ?? "",
      )
    ) {
      cause =
        "Project ineligible for free-tier generation. Keep external generation disabled.";
    }
  }
  return response;
}
const env = process.env;
if (!env.GEMINI_API_KEY || env.GEMINI_FREE_CONFIRMED !== "true") {
  console.error(
    "Missing private Gemini binding or free-tier confirmation. No request sent.",
  );
  process.exit(2);
}
const load = createRequire(import.meta.url);
function moduleFrom(name, deps = {}) {
  const exports = {};
  const src = readFileSync(
    new URL("../lib/" + name + ".ts", import.meta.url),
    "utf8",
  );
  runInNewContext(
    ts.transpile(src, {
      target: ts.ScriptTarget.ES2022,
      module: ts.ModuleKind.CommonJS,
    }),
    {
      exports,
      require: (id) => deps[id] ?? load(id),
      Buffer,
      AbortSignal,
      process: { env },
      fetch: probeFetch,
    },
  );
  return exports;
}
try {
  const { initial, schema } = moduleFrom("policy");
  const policy = schema.parse({
    ...initial,
    external: true,
    groq: false,
    fallback: false,
    geminiModel: process.argv[2] || "gemini-3.8-flash",
  });
  let event;
  const { teach } = moduleFrom("professor", {
    "./core": moduleFrom("core"),
    "./notes": {},
    "./auth": { isOwner: () => true },
    "./control": {
      available: () => {},
      record: async (e) => {
        event = e;
      },
      reserveGeneration: async () => async () => {},
    },
  });
  const result = await teach({ _id: "synthetic" }, policy, {
    material: "",
    level: "Beginner",
    action: "Ask",
    query: "What is the speed? Include the numerical result in m/s.",
    consent: true,
    probe: true,
  });
  const ok =
    result.provider === "Gemini" &&
    /\b5(?:\.0+)?\b/.test(result.text) &&
    result.evidence === result.passages[0].quote &&
    event?.input > 0 &&
    event?.output > 0;
  console.log(
    JSON.stringify({
      model: policy.geminiModel,
      verified: ok,
      status: event?.result ?? "skipped",
      cause,
      input: event?.input,
      output: event?.output,
      ms: event?.ms,
    }),
  );
  if (!ok) process.exitCode = 1;
} catch {
  console.error("Gemini preflight failed. No response content logged.");
  process.exitCode = 1;
}
