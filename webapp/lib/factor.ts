import {
  randomBytes,
  createHmac,
  createCipheriv,
  createDecipheriv,
} from "node:crypto";
import { z } from "zod";
import { Account, fail } from "./core";
import { digest, isAdmin } from "./auth";
import { reserve, save } from "./store";
import { record } from "./control";
export type Factor = { key: string; codes: string[]; last: number };
function cipherKey() {
  return Buffer.from(digest("totp-v1"), "hex");
}
function seal(raw: Buffer) {
  const iv = randomBytes(12),
    c = createCipheriv("aes-256-gcm", cipherKey(), iv);
  return Buffer.concat([iv, c.update(raw), c.final(), c.getAuthTag()]).toString(
    "base64",
  );
}
function open(s: string) {
  const data = Buffer.from(s, "base64"),
    d = createDecipheriv("aes-256-gcm", cipherKey(), data.subarray(0, 12));
  d.setAuthTag(data.subarray(-16));
  return Buffer.concat([d.update(data.subarray(12, -16)), d.final()]);
}
function matches(secret: string, code: string, last: number) {
  const time = Math.floor(Date.now() / 30000);
  for (const n of [time, time - 1, time + 1]) {
    if (n <= last) continue;
    const b = Buffer.alloc(8);
    b.writeBigUInt64BE(BigInt(n));
    const h = createHmac("sha1", open(secret)).update(b).digest();
    if (
      String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1000000).padStart(
        6,
        "0",
      ) === code
    )
      return n;
  }
  return 0;
}
export async function checkFactor(a: Account, value: unknown) {
  if (!a.factor) return;
  const code = z
    .string()
    .max(64)
    .parse(value ?? "")
    .trim();
  await reserve("factor:" + a._id, 10, 900000);
  const n = matches(a.factor.key, code, a.factor.last),
    index = a.factor.codes.indexOf(digest("backup:" + code));
  if (!n && index < 0) fail(403, "Enter your authenticator or recovery code.");
  if (n) a.factor.last = n;
  else a.factor.codes.splice(index, 1);
  a.step = Date.now();
}
export async function factor(a: Account, raw: unknown) {
  if (!isAdmin(a)) fail(403, "Staff only.");
  const { op, code, password } = z
    .object({
      op: z.enum(["begin", "finish", "confirm"]),
      code: z.string().max(64).optional(),
      password: z.string().max(72).optional(),
    })
    .parse(raw);
  await reserve("enroll:" + a._id, 10, 900000);
  if (op === "confirm" && a.factor) {
    await checkFactor(a, code);
    await save(a);
    return { ok: true };
  }
  if (a.factor) fail(409, "Authenticator already enrolled.");
  if (op === "begin") {
    const bcrypt = (await import("bcryptjs")).default;
    if (!password || !(await bcrypt.compare(password, a.passwordHash)))
      fail(403, "Confirm your password.");
    const bytes = randomBytes(20);
    a.pendingFactor = { key: seal(bytes), expires: Date.now() + 300000 };
    await save(a);
    const bits = [...bytes].map((x) => x.toString(2).padStart(8, "0")).join("");
    return {
      setup: bits
        .match(/.{5}/g)!
        .map((s) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567"[parseInt(s, 2)])
        .join(""),
    };
  }
  const pending = a.pendingFactor;
  if (!pending || pending.expires < Date.now())
    fail(400, "Restart enrollment.");
  const last = matches(pending.key, code || "", 0);
  if (!last) fail(400, "Check your authenticator code.");
  const codes = Array.from({ length: 8 }, () =>
    randomBytes(10).toString("hex"),
  );
  a.factor = {
    key: pending.key,
    last,
    codes: codes.map((x) => digest("backup:" + x)),
  };
  delete a.pendingFactor;
  a.step = Date.now();
  await save(a);
  await record({
    actor: a._id,
    action: "enroll",
    target: "authentication",
    result: "success",
  });
  return { codes };
}
