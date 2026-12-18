import { publisherId } from "./core";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import {
  Account,
  Question,
  byId,
  title,
  content,
  fail,
  requireSetting,
} from "./core";
import { save, usageSummary } from "./store";
import { isAdmin } from "./auth";

const sourceFields = z
  .object({ topic: title, text: content, reference: content, source: title })
  .strict();
export async function adminAction(
  user: Account,
  method: string,
  id: string | undefined,
  read: () => Promise<unknown>,
) {
  if (!isAdmin(user)) fail(403, "Administrator access required.");
  if (user._id !== publisherId()) {
    const root = await (
      await import("./store")
    ).readUser({ _id: publisherId() || "none" });
    if (!root) fail(503, "Shared bank unavailable.");
    user = root;
  }
  const entries = (user.published ??= []);
  if (method === "GET" && !id) {
    const usage = await usageSummary();
    const models = await fetch(
      new URL("/models", requireSetting("INFERENCE_URL")),
      {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(30000),
        headers: {
          Authorization: "Bearer " + requireSetting("INFERENCE_TOKEN"),
        },
      },
    )
      .then(async (r) =>
        r.ok
          ? z
              .object({
                topic_classifier: title,
                answer_grader: title,
                similarity: title,
                speech: title.nullable(),
              })
              .parse(await r.json())
          : null,
      )
      .catch(() => null);
    return { usage, entries, models };
  }
  if (method === "POST" && !id) {
    if (entries.length >= 60)
      fail(409, "Shared bank is full. Remove an older question.");
    const entry: Question = {
      ...sourceFields.parse(await read()),
      id: randomUUID(),
      subjectId: "bank",
      paperId: "bank",
      page: null,
      confidence: null,
      similarIds: [],
      modelVersion: "curated-admin-v1",
    };
    entries.unshift(entry);
  } else if (method === "PATCH" && id) {
    Object.assign(byId(entries, id), sourceFields.parse(await read()));
  } else if (method === "DELETE" && id) {
    byId(entries, id);
    user.published = entries.filter((entry) => entry.id !== id);
  } else fail(404, "Route not found.");
  await save(user);
  return { ok: true };
}
