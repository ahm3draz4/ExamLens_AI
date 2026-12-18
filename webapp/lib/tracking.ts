import { AsyncLocalStorage } from "node:async_hooks";
import { record } from "./control";
import { Fault } from "./core";
export const context = new AsyncLocalStorage<{ id: string }>();
export async function measured<T>(path: string, run: () => Promise<T>) {
  const actor = context.getStore()?.id;
  if (!actor) return run();
  const start = Date.now();
  let result = "success",
    model = (
      {
        "/extract": "PDFium",
        "/grade": "grading-cpu-v3",
        "/classify": "classification-cpu-v3",
        "/similarity": "MiniLM",
        "/transcribe": "Whisper",
      } as Record<string, string>
    )[path];
  try {
    const response = await run();
    if (
      response &&
      typeof response === "object" &&
      "model_version" in response &&
      typeof response.model_version === "string"
    )
      model = response.model_version;
    return response;
  } catch (e) {
    result = e instanceof Fault ? "HTTP " + e.status : "failed";
    throw e;
  } finally {
    await record({
      actor,
      action: path,
      target: "inference",
      provider: "ExamLens",
      model,
      result,
      ms: Date.now() - start,
    }).catch(() => {});
  }
}
