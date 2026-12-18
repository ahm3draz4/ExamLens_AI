import { z } from "zod";
import {
  confidence,
  content,
  fail,
  Fault,
  requireSetting,
  title,
} from "./core";

import { measured } from "./tracking";
function call<T>(path: string, data: object, schema: z.ZodType<T>) {
  return measured(path, () => invoke(path, data, schema));
}
async function invoke<T>(path: string, data: object, schema: z.ZodType<T>) {
  const url = new URL(path, requireSetting("INFERENCE_URL"));
  const token = requireSetting("INFERENCE_TOKEN");
  if (
    url.protocol !== "https:" &&
    !(
      url.protocol === "http:" &&
      ["127.0.0.1", "localhost"].includes(url.hostname)
    )
  )
    fail(503, "Use HTTPS for remote model requests.");
  try {
    const multi = data instanceof FormData;
    const res = await fetch(url, {
      method: "POST",
      redirect: "error",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + token,
        ...(multi ? {} : { "Content-Type": "application/json" }),
      },
      body: multi ? data : JSON.stringify(data),
      signal: AbortSignal.timeout(path === "/transcribe" ? 60000 : 30000),
    });
    if ([400, 413, 415, 422].includes(res.status))
      fail(
        422,
        "Unable to process this input. Try a shorter answer or paste clear text.",
      );
    if (!res.ok)
      fail(
        503,
        path === "/transcribe"
          ? "Speech recognition is unavailable. Type your answer instead."
          : "The model service is unavailable. Try again later.",
      );
    const result = schema.safeParse(await res.json());
    if (!result.success)
      fail(502, "The model returned an invalid result. Please retry.");
    return result.data;
  } catch (e) {
    if (e instanceof Fault) throw e;
    fail(503, "Could not reach the model. Check the connection and retry.");
  }
}

function upload(file: File) {
  const form = new FormData();
  form.set(
    "file",
    file,
    file.type === "application/pdf" ? "paper.pdf" : "answer",
  );
  return form;
}
export function transcribe(file: File) {
  return call(
    "/transcribe",
    upload(file),
    z.object({ text: content, model_version: title }),
  );
}
export function extract(file: File) {
  return call(
    "/extract",
    upload(file),
    z.object({
      text: z.string().max(200000),
      pages: z.array(z.string().max(200000)).max(50),
      incomplete_pages: z.array(z.number().int().positive()),
    }),
  );
}
export function classify(questions: string[]) {
  return call(
    "/classify",
    { questions },
    z.object({
      items: z
        .array(
          z.object({
            category: title,
            confidence,
            unsupported: z.boolean(),
            model_version: title,
          }),
        )
        .length(questions.length),
    }),
  );
}
export function grade(question: string, reference: string, answer: string) {
  return call(
    "/grade",
    { question, reference, answer },
    z.object({
      label: z.enum(["incorrect", "partial", "correct"]),
      confidence,
      review_required: z.boolean(),
      model_version: title,
      feedback: content,
    }),
  );
}
export function similar(texts: string[]) {
  const index = z
    .number()
    .int()
    .min(0)
    .max(texts.length - 1);
  return call(
    "/similarity",
    { texts },
    z.object({
      model_version: title,
      pairs: z
        .array(
          z.object({ i: index, j: index, score: z.number().min(-1).max(1) }),
        )
        .max(10000),
    }),
  );
}
