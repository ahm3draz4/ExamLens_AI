import type { Policy } from "./policy";
export type Service = "Groq" | "OpenRouter";
export function keyFor(service: Service) {
  if (service === "Groq") {
    const key =
      process.env.GROQ_API_KEY ||
      process.env.Groq_Api_key ||
      process.env.Grok_API_KEY;
    return process.env.GROQ_FREE_CONFIRMED === "true" && key?.startsWith("gsk_")
      ? key
      : undefined;
  }
  return (
    process.env.OPENROUTER_API_KEY ||
    process.env.Openrouter_API_Key ||
    undefined
  );
}
export function routes(p: Policy, action: string, query: string) {
  const quick =
    ["Prepare", "Topic"].includes(action) &&
    !/[=÷×]|\d\s*[+*/-]|\b(?:solve|calculate|derive|math|formula)\b/i.test(
      query,
    );
  const groq = quick ? p.quickModel : p.groqModel;
  const order: Service[] =
    p.primary === "Groq" ? ["Groq", "OpenRouter"] : ["OpenRouter", "Groq"];
  const enabled = order.filter(
    (s) => keyFor(s) && (s === "Groq" ? p.groq : p.router && !!p.routerModel),
  );
  const pairs = enabled.map((provider) => ({
    provider,
    model: provider === "Groq" ? groq : p.routerModel,
  }));
  if (
    p.fallback &&
    enabled.length === 1 &&
    enabled[0] === "Groq" &&
    p.quickModel !== p.groqModel
  )
    pairs.push({ provider: "Groq", model: quick ? p.groqModel : p.quickModel });
  return pairs.slice(0, p.fallback ? 2 : 1);
}
const router = "https://openrouter.ai/api/v1";
let checked: { until: number; models: string[] } | undefined;
export async function freeModels() {
  if (checked && checked.until > Date.now()) return checked.models;
  const response = await fetch(router + "/models", {
    signal: AbortSignal.timeout(4500),
    redirect: "error",
    cache: "no-store",
  });
  if (!response.ok) throw Error("Catalog unavailable");
  const rows = await response.json();
  const models: string[] = rows.data
    .filter(
      (r: { id: string; pricing?: Record<string, string> }) =>
        typeof r.id === "string" &&
        /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+:free$/.test(r.id) &&
        r.pricing &&
        ["prompt", "completion"].every((k) =>
          /^0(?:\.0+)?$/.test(String(r.pricing?.[k])),
        ) &&
        Object.values(r.pricing).every((n) => /^0(?:\.0+)?$/.test(String(n))),
    )
    .map((r: { id: string }) => r.id);
  checked = { models, until: Date.now() + 60000 };
  return models;
}
export async function complete(
  provider: Service,
  model: string,
  instruction: string,
  prompt: string,
  p: Policy,
) {
  const key = keyFor(provider);
  if (!key) throw Error("No binding");
  const groq = provider === "Groq";
  if (
    !groq &&
    (!model.endsWith(":free") || !(await freeModels()).includes(model))
  )
    throw Error("No verified free model");
  const body = {
    model,
    temperature: 0.2,
    messages: [
      { role: "system", content: instruction },
      { role: "user", content: prompt },
    ],
    response_format: { type: "json_object" },
    ...(groq
      ? {
          max_completion_tokens: p.output,
          ...(model.startsWith("openai/")
            ? { reasoning_effort: "low", include_reasoning: false }
            : {}),
        }
      : {
          max_tokens: p.output,
          provider: {
            allow_fallbacks: false,
            max_price: { prompt: 0, completion: 0, request: 0 },
            data_collection: "deny",
          },
        }),
  };
  return fetch(
    (groq ? "https://api.groq.com/openai/v1" : router) + "/chat/completions",
    {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + key,
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(p.timeout * 1000),
    },
  );
}
