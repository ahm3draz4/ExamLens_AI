import { z } from "zod";
import { type Account, byId, fail } from "./core";
import { isAdmin } from "./auth";
import { defaults, type Site } from "./site";
import { save, readUser, roster } from "./store";
import { brandingImage } from "./storage";
export async function manage(
  user: Account,
  method: string,
  page: number,
  read: (upload?: boolean) => Promise<unknown>,
) {
  if (!isAdmin(user)) fail(403, "Administrator access required.");
  if (method === "GET")
    return {
      ...(await roster(z.number().int().min(0).max(100000).parse(page))),
      draft: user.draft ?? user.site ?? defaults,
      site: user.site ?? defaults,
    };
  if (method !== "POST") fail(405, "Unsupported operation.");
  const raw = await read(true);
  const { op } = z.object({ op: z.string() }).parse(raw);
  if (op === "image")
    return {
      url: await brandingImage(
        z.object({ file: z.instanceof(File) }).parse(raw).file,
      ),
    };
  if (["draft", "publish", "reset"].includes(op)) {
    const content =
      op === "reset"
        ? defaults
        : z
            .object({
              content: z.record(
                z.string(),
                z
                  .string()
                  .trim()
                  .max(900)
                  .regex(/^[^<>\u0000]*$/),
              ),
            })
            .parse(raw).content;
    const next = { ...defaults };
    for (const k of Object.keys(defaults) as (keyof Site)[]) {
      const v = content[k];
      if (
        typeof v !== "string" ||
        (k === "heading" && !v) ||
        (/Title$|heading|accent|banner/.test(k) && v.length > 100)
      )
        fail(400, "Complete the heading and keep titles under 100 characters.");
      if (
        (k === "logo" || k === "illustration") &&
        v &&
        (!/^https:\/\/res\.cloudinary\.com\/[\w-]+\/image\/upload\/v\d+\/examlens-brand\/[\w-]+\.jpg$/.test(
          v,
        ) ||
          !v.startsWith(
            "https://res.cloudinary.com/" +
              process.env.CLOUDINARY_CLOUD_NAME +
              "/",
          ))
      )
        fail(400, "Upload a branding image first.");
      next[k] = v;
    }
    user.draft = next;
    if (op !== "draft") user.site = next;
    await save(user);
    return { content: next };
  }
  const { owner, id, value } = z
    .object({ owner: z.uuid(), id: z.uuid().optional(), value: z.boolean() })
    .parse(raw);
  const target = await readUser({ _id: owner });
  if (!target || isAdmin(target)) fail(404, "Student not found.");
  if (op === "account") {
    target.disabled = value;
    target.session = "";
    target.expires = 0;
  } else if (op === "material" && id)
    byId(target.materials ?? [], id).blocked = value;
  else if (op === "issue" && id) byId(target.issues ?? [], id).resolved = value;
  else fail(400, "Unknown action.");
  await save(target);
  return { ok: true };
}
