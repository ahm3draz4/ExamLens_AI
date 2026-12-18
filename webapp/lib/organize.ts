import { z } from "zod";
import { Account, byId } from "./core";
import { save } from "./store";
export async function organize(a: Account, raw: unknown) {
  const data = z
    .discriminatedUnion("op", [
      z.object({
        op: z.literal("subject"),
        id: z.uuid(),
        semester: z.string().trim().max(60),
        notes: z.string().max(10000),
      }),
      z.object({ op: z.literal("bookmark"), id: z.uuid(), value: z.boolean() }),
      z.object({
        op: z.literal("tag"),
        id: z.uuid(),
        tag: z.string().trim().max(120),
      }),
      z.object({ op: z.literal("read"), id: z.string().max(60) }),
      z.object({ op: z.literal("mute"), value: z.boolean() }),
    ])
    .parse(raw);
  if (data.op === "subject")
    Object.assign(byId(a.subjects, data.id), {
      semester: data.semester,
      notes: data.notes,
    });
  if (data.op === "bookmark")
    byId(a.questions, data.id).bookmarked = data.value;
  if (data.op === "tag") byId(a.materials ?? [], data.id).tag = data.tag;
  if (data.op === "read")
    for (const n of a.notices || [])
      if (!data.id || n.id === data.id) n.read = true;
  if (data.op === "mute") a.muted = data.value;
  await save(a);
  return { ok: true };
}
