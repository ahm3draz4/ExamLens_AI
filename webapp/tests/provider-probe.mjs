// Explicit single-request preflight, synthetic evidence only. No real accounts.
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { runInNewContext } from "node:vm";
import ts from "typescript";
const env = process.env;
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
      fetch,
    },
  );
  return exports;
}
try {
  const { initial, schema } = moduleFrom("policy");
  const router = process.argv[2]?.endsWith(":free");
  const policy = schema.parse({
    ...initial,
    external: true,
    fallback: false,
    groq: !router,
    router,
    primary: router ? "OpenRouter" : "Groq",
    ...(router
      ? { routerModel: process.argv[2] }
      : { groqModel: process.argv[2] || initial.groqModel }),
  });
  const providers = moduleFrom("providers");
  if (!providers.keyFor(policy.primary)) throw Error();
  let event;
  const { teach } = moduleFrom("professor", {
    "./core": moduleFrom("core"),
    "./notes": {},
    "./providers": providers,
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
    result.provider === policy.primary &&
    /\b5(?:\.0+)?\b/.test(result.text) &&
    result.evidence === result.passages[0].quote &&
    event?.input > 0 &&
    event?.output > 0;
  console.log(
    JSON.stringify({
      model: router ? policy.routerModel : policy.groqModel,
      verified: ok,
      status: event?.result ?? "skipped",

      input: event?.input,
      output: event?.output,
      ms: event?.ms,
    }),
  );
  if (!ok) process.exitCode = 1;
} catch {
  console.error("Provider preflight failed. No response content logged.");
  process.exitCode = 1;
}
