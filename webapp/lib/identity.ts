import {
  createHmac,
  randomBytes,
  randomInt,
  timingSafeEqual,
  createPublicKey,
  verify,
} from "node:crypto";
import { after, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import bcrypt from "bcryptjs";
import { Account, fail, local, requireSetting, title } from "./core";
import { readUser, reserve, save, remote } from "./store";
import { record, settings, available } from "./control";
import {
  authenticate,
  credentials,
  digest,
  isAdmin,
  signIn,
  newAccount,
} from "./auth";
export const site = "https://examlens-ai.vercel.app";
const callback = site + "/api/auth/google/callback";
const random = () => randomBytes(32).toString("base64url");
const secure = {
  secure: !local,
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/api/auth",
  maxAge: 300,
};
const same = (a: string, b: string) =>
  a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const ip = (req: NextRequest) =>
  digest(
    "network:" +
      (
        req.headers.get("x-vercel-forwarded-for") ||
        req.headers.get("x-real-ip") ||
        "local"
      ).split(",")[0],
  );
export function googleReady() {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}
export async function google(req: NextRequest, start: boolean) {
  const client_id = process.env.GOOGLE_CLIENT_ID!;
  const url = new URL("/login?google=failed", site);
  if (!googleReady()) fail(503, "Google sign-in is unavailable.");
  const cryptoHash = (s: string) =>
    requireHash("sha256").update(s).digest("base64url");
  if (start) {
    const state = random(),
      nonce = random(),
      verifier = random();
    const params = new URLSearchParams({
      client_id,
      redirect_uri: callback,
      response_type: "code",
      scope: "openid email profile",
      state,
      nonce,
      code_challenge: cryptoHash(verifier),
      code_challenge_method: "S256",
    });
    const res = NextResponse.redirect(
      "https://accounts.google.com/o/oauth2/v2/auth?" + params,
    );
    const value = [state, nonce, verifier, Date.now()].join(".");
    res.cookies.set(
      "el-google",
      value + "." + digest("oauth:" + value),
      secure,
    );
    return res;
  }
  try {
    const [state, nonce, verifier, when, mac] = (
      req.cookies.get("el-google")?.value || ""
    ).split(".");
    const code = req.nextUrl.searchParams.get("code");
    if (
      !mac ||
      !same(digest("oauth:" + [state, nonce, verifier, when].join(".")), mac) ||
      Date.now() - Number(when) > 300000 ||
      state !== req.nextUrl.searchParams.get("state") ||
      !code
    )
      throw Error();
    const opts = {
      redirect: "error" as const,
      cache: "no-store" as const,
      signal: AbortSignal.timeout(9000),
    };
    const r = await fetch("https://oauth2.googleapis.com/token", {
      ...opts,
      method: "POST",
      body: new URLSearchParams({
        client_id,
        client_secret: process.env.GOOGLE_CLIENT_SECRET!,
        code,
        code_verifier: verifier,
        redirect_uri: callback,
        grant_type: "authorization_code",
      }),
    });
    if (!r.ok) throw Error();
    const token = (await r.json()).id_token;
    const [header, payload, sig] = z
      .string()
      .max(16000)
      .parse(token)
      .split(".");
    const decode = (s: string) =>
      JSON.parse(Buffer.from(s, "base64url").toString());
    const h = decode(header);
    if (h.alg !== "RS256" || !h.kid) throw Error();
    const keys = await (
      await fetch("https://www.googleapis.com/oauth2/v3/certs", opts)
    ).json();
    const key = keys.keys.find((k: { kid: string }) => k.kid === h.kid);
    if (
      !key ||
      !verify(
        "RSA-SHA256",
        Buffer.from(header + "." + payload),
        createPublicKey({ key, format: "jwk" }),
        Buffer.from(sig, "base64url"),
      )
    )
      throw Error();
    const c = z
      .object({
        iss: z.enum(["accounts.google.com", "https://accounts.google.com"]),
        aud: z.literal(client_id),
        azp: z.literal(client_id).optional(),
        sub: z.string().min(1).max(255),
        exp: z.number(),
        iat: z.number(),
        nonce: z.literal(nonce),
        email_verified: z.literal(true),
        email: z.string().email().toLowerCase(),
        name: title.optional(),
      })
      .parse(decode(payload));
    if (c.exp <= Date.now() / 1000 || c.iat > Date.now() / 1000 + 60)
      throw Error();
    const cfg = await settings();
    if (cfg.maintenance || local) throw Error();
    const col = (await remote()).users;
    await col.createIndex({ googleId: 1 }, { unique: true, sparse: true });
    let user: Account | null = await col.findOne({ googleId: c.sub });
    const register = !user;
    if (!user) {
      available(cfg, "registration");
      if (await readUser({ email: c.email })) throw Error();
      user = newAccount(c.name || "Student", c.email, "");
      user.googleId = c.sub;
      user.verified = true;
    }
    if (user.disabled || isAdmin(user) || user.email !== c.email) throw Error();
    const response = await signIn(
      user,
      register,
      NextResponse.redirect(new URL("/dashboard", site)),
    );
    response.cookies.set("el-google", "", { ...secure, maxAge: 0 });
    return response;
  } catch {
    return NextResponse.redirect(url);
  }
}
import { createHash as requireHash } from "node:crypto";
export function provider() {
  if (!z.string().email().safeParse(process.env.EMAIL_FROM).success) return "";
  if (process.env.BREVO_API_KEY) return "Brevo";
  if (
    process.env.RESEND_API_KEY &&
    !process.env.EMAIL_FROM!.endsWith("@resend.dev")
  )
    return "Resend";
  return "";
}
const audit = (action: string, result: string) =>
  record({ actor: "system", target: "mail", action, result });
async function send(
  to: string,
  kind: "verify" | "reset" | "changed" | "google" | "test",
  code = "",
) {
  const p = provider(),
    cfg = await settings();
  if (!p) fail(503, "Email delivery has not been configured.");
  await reserve("mail-budget", cfg.emailLimit ?? 50).catch(async (e) => {
    await audit("mail", "limited");
    throw e;
  });
  const email = process.env.EMAIL_FROM!,
    name = cfg.sender || "ExamLens AI";
  const subject = {
    verify: "Verify your email",
    reset: "Reset your password",
    changed: "Your password was changed",
    google: "Recover your Google account",
    test: "Delivery test",
  }[kind];
  const message = code
    ? "Your one-time code expires in 10 minutes. Never share it."
    : kind === "google"
      ? "Use Google account recovery at https://accounts.google.com/signin/recovery."
      : kind === "changed"
        ? "All previous sessions have ended. If this was unexpected, contact support immediately."
        : "Your transactional email connection accepted a test request.";
  const help =
    cfg.support || "Use Feedback on the ExamLens website for support.";
  const text = [
    "ExamLens AI",
    subject,
    code,
    message,
    "If you did not request a code, ignore it.",
    site,
    help,
  ].join("\n");
  const html =
    '<section style="font:16px Arial;color:#123d34;padding:24px"><strong>◉ ExamLens AI</strong><h2>' +
    subject +
    '</h2><b style="font-size:28px;letter-spacing:5px">' +
    code +
    "</b><p>" +
    message +
    '</p><p>If you did not request a code, ignore it.</p><a href="' +
    site +
    '">Open ExamLens</a><p>' +
    help +
    "</p></section>";
  const brevo = p === "Brevo";
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (brevo) headers["api-key"] = process.env.BREVO_API_KEY!;
  else headers.Authorization = "Bearer " + process.env.RESEND_API_KEY;
  const r = await fetch(
    brevo
      ? "https://api.brevo.com/v3/smtp/email"
      : "https://api.resend.com/emails",
    {
      method: "POST",
      redirect: "error",
      headers,
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify(
        brevo
          ? {
              sender: { email, name },
              to: [{ email: to }],
              subject,
              htmlContent: html,
              textContent: text,
            }
          : { from: name + " <" + email + ">", to: [to], subject, html, text },
      ),
    },
  ).catch(() => null);
  await audit(
    "mail",
    r?.ok ? "accepted" : "failed " + (r?.status || "connection"),
  );
  if (!r?.ok) fail(503, "Email service unavailable.");
}
export async function testEmail() {
  await send(process.env.EMAIL_FROM || "", "test");
  return { accepted: true };
}
export type Challenge = {
  hash: string;
  until: number;
  tries: number;
  sent: number;
  grant?: string;
};
export async function recovery(req: NextRequest, action: string, raw: unknown) {
  const cfg = await settings();
  if (!provider() || cfg.recovery === false)
    fail(
      503,
      "Password recovery is unavailable. Contact support through Feedback.",
    );
  const email = z.object({ email: credentials.shape.email }).parse(raw).email;
  const generic = () => NextResponse.json({ ok: true });
  try {
    await reserve("recover-ip:" + ip(req), 30, 900000);
    await reserve("recover:" + digest(email), 16, 900000);
  } catch (e) {
    await audit("recovery", "limited");
    throw e;
  }
  const a = await readUser({ email });
  const now = Date.now();
  if (action === "forgot") {
    await audit("recovery", "requested");
    const schedule = async () => {
      if (
        !a ||
        a.disabled ||
        isAdmin(a) ||
        now - (a.challenge?.sent || 0) < 60000
      )
        return;
      try {
        await reserve("resend:" + digest(email), 4, 3600000);
        const code = randomInt(1000000).toString().padStart(6, "0");
        a.challenge = {
          hash: digest("reset:" + a._id + code),
          until: now + 600000,
          tries: 0,
          sent: now,
        };
        await save(a);
        await send(
          email,
          a.googleId ? "google" : "reset",
          a.googleId ? "" : code,
        );
      } catch {
        /* Same public result for unavailable accounts and failed delivery. */
      }
    };
    if (local) await schedule();
    else after(schedule);
    return generic();
  }
  const c = a?.challenge;
  if (
    !a ||
    a.disabled ||
    isAdmin(a) ||
    a.googleId ||
    !c ||
    c.until <= now ||
    c.tries >= 5
  )
    fail(400, "Invalid or expired request.");
  if (action === "verify") {
    const code = z
      .object({ code: z.string().regex(/^\d{6}$/) })
      .parse(raw).code;
    if (c.grant || !same(c.hash, digest("reset:" + a._id + code))) {
      c.tries++;
      await save(a);
      fail(400, "Invalid or expired request.");
    }
    const grant = random();
    c.hash = "";
    c.grant = digest("grant:" + grant);
    c.until = now + 300000;
    await save(a);
    const res = generic();
    res.cookies.set("el-reset", grant, secure);
    return res;
  }
  if (
    !c.grant ||
    !same(
      c.grant,
      digest("grant:" + (req.cookies.get("el-reset")?.value || "")),
    )
  )
    fail(400, "Invalid or expired request.");
  const data = credentials.extend({ confirm: z.string() }).parse(raw);
  if (data.password !== data.confirm) fail(400, "Passwords must match.");
  a.passwordHash = await bcrypt.hash(data.password, 12);
  a.verified = true;
  delete a.challenge;
  a.session = "";
  a.expires = 0;
  notify(a, "Password changed. Previous sessions ended.", "settings", true);
  await save(a);
  await audit("recovery", "completed");
  await send(email, "changed").catch(() => {});
  const res = generic();
  res.cookies.set("el-reset", "", { ...secure, maxAge: 0 });
  return res;
}
export async function registration(req: NextRequest, raw: unknown) {
  if (!provider()) return authenticate("register", raw);
  const data = credentials
    .extend({
      name: title,
      code: z
        .string()
        .regex(/^\d{6}$/)
        .optional(),
    })
    .parse(raw);
  await reserve("register-ip:" + ip(req), 25, 900000);
  const key = "verify:" + digest(data.email);
  const col = (await remote()).db.collection<
    Challenge & { _id: string; expires: Date }
  >("verification");
  await col.createIndex({ expires: 1 }, { expireAfterSeconds: 0 });
  const now = Date.now();
  if (!data.code) {
    await reserve(key, 5, 3600000);
    const code = randomInt(1000000).toString().padStart(6, "0");
    const entry = {
      hash: digest(key + code),
      sent: now,
      until: now + 600000,
      tries: 0,
      expires: new Date(now + 600000),
    };
    const prev = await col.findOne({ _id: key });
    if (!prev || prev.sent <= now - 60000) {
      const ok = prev
        ? (await col.replaceOne({ _id: key, sent: prev.sent }, entry))
            .matchedCount
        : await col
            .insertOne({ _id: key, ...entry })
            .then(() => 1)
            .catch(() => 0);
      if (ok) {
        await audit("verification", "requested");
        await send(data.email, "verify", code);
      }
    }
    return NextResponse.json({ verification: true });
  }
  const entry = await col.findOneAndUpdate(
    { _id: key, until: { $gt: now }, tries: { $lt: 5 } },
    { $inc: { tries: 1 } },
  );
  if (
    !entry ||
    !same(entry.hash, digest(key + data.code)) ||
    !(await col.deleteOne({ _id: key, hash: entry.hash, sent: entry.sent }))
      .deletedCount
  )
    fail(400, "Invalid or expired verification code.");
  await audit("verification", "completed");
  return authenticate("register", data, true);
}
export function notify(
  a: Account,
  text: string,
  path: string,
  security = false,
) {
  if (!security && a.muted) return;
  a.notices = [
    { id: random(), text, path, time: Date.now(), read: false },
    ...(a.notices || []),
  ].slice(0, 50);
}
