import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { randomUUID, createHmac, randomBytes } from "node:crypto";
import { Account, fail, requireSetting, title } from "./core";
import { readUser, addUser, save, reserve } from "./store";

const cookie = "examlens-session";
const duration = 7 * 86400;
function digest(value: string) {
  const key = requireSetting("AUTH_SECRET");
  if (key.length < 32)
    fail(503, "Authentication requires a secure server secret.");
  return createHmac("sha256", key).update(value).digest("hex");
}
export const isOwner = (account: Account) =>
  !!process.env.OWNER_ACCOUNT_ID &&
  process.env.OWNER_ACCOUNT_ID !== process.env.ADMIN_ACCOUNT_ID &&
  account._id === process.env.OWNER_ACCOUNT_ID;
export const isAdmin = (account: Account) =>
  isOwner(account) ||
  !!account.operator ||
  Boolean(
    process.env.ADMIN_ACCOUNT_ID &&
    account._id === process.env.ADMIN_ACCOUNT_ID,
  );
export function publicUser(account: Account) {
  return {
    role: isOwner(account) ? "owner" : isAdmin(account) ? "admin" : "student",
    id: account._id,
    email: account.email,
    name: account.name,
    speak: account.speak,
  };
}
function sessionCookie(res: NextResponse, value: string) {
  res.cookies.set(cookie, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: value ? duration : 0,
  });
  return res;
}
export async function current(req: NextRequest) {
  return fromSession(req.cookies.get(cookie)?.value);
}
export async function fromSession(token?: string) {
  if (!token || !/^[a-f0-9-]{36}\.[a-f0-9]{64}$/.test(token))
    fail(401, "Please log in.");
  const user = await readUser({ _id: token.split(".")[0] });
  if (
    !user ||
    user.disabled ||
    !user.session ||
    user.session !== digest(token) ||
    user.expires <= Date.now()
  )
    fail(401, "Please log in again.");
  return user;
}
const credentials = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  password: z
    .string()
    .min(8)
    .max(72)
    .refine((p) => Buffer.byteLength(p) <= 72),
});
export async function authenticate(action: string, input: unknown) {
  const register = action === "register";
  const parsed = (
    register ? credentials.extend({ name: title }) : credentials
  ).safeParse(input);
  if (!parsed.success)
    fail(
      400,
      "Enter a valid email and a password of at least 8 characters (up to 72 bytes). Include a name when registering.",
    );
  const { email, password } = parsed.data;
  await reserve("auth-" + digest(email), 12, 900000);
  const token = randomBytes(32).toString("hex");
  let user: Account;
  if (register) {
    user = {
      _id: randomUUID(),
      created: Date.now(),
      name: title.parse((input as { name: string }).name),
      email,
      passwordHash: await bcrypt.hash(password, 12),
      session: "",
      expires: 0,
      speak: false,
      revision: 0,
      subjects: [],
      papers: [],
      questions: [],
      attempts: [],
    };
  } else {
    const existing = await readUser({ email });
    const ok = existing
      ? await bcrypt.compare(password, existing.passwordHash)
      : await bcrypt.hash(password, 12).then(() => false);
    if (!existing || !ok) fail(401, "Email or password is incorrect.");
    if (existing.disabled)
      fail(403, "Account suspended. Contact the administrator.");
    user = existing;
  }
  const value = user._id + "." + token;
  user.lastLogin = Date.now();
  user.session = digest(value);
  user.expires = Date.now() + duration * 1000;
  if (register) await addUser(user);
  else await save(user);
  return sessionCookie(
    NextResponse.json(
      { user: publicUser(user) },
      { status: register ? 201 : 200 },
    ),
    value,
  );
}
export async function logout(user: Account) {
  user.expires = 0;
  user.session = "";
  await save(user);
  return sessionCookie(NextResponse.json({ ok: true }), "");
}
