"use client";

import { Recovery } from "./Access";
import { useEffect, useState, type FormEvent } from "react";
import { useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { Brand, StudyArt } from "./Brand";
import { api, issue, nav } from "./client";
export function Auth({
  register,
  site,
}: {
  register: boolean;
  site?: import("../lib/site").Site;
}) {
  const ready = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [recover, R] = useState(false),
    [opts, O] = useState({ google: false, recovery: false }),
    [verify, V] = useState(false),
    [factor, F] = useState(false);
  useEffect(() => {
    api<typeof opts>("auth/options")
      .then(O)
      .catch(() => {});
    queueMicrotask(() => {
      const p = new URLSearchParams(location.search);
      if (p.has("google"))
        setError(
          "Google sign-in failed. For existing accounts, use your original login.",
        );
      if (p.has("reset"))
        setError("Password changed. Log in with your new password.");
    });
  }, []);
  const [visible, setVisible] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      const res = await api<{
        verification?: boolean;
        user?: { role: string };
      }>(register ? "auth/register" : "auth/login", values);
      if (res.verification) {
        V(true);
        setBusy(false);
        return;
      }
      const from = new URLSearchParams(location.search).get("from");
      location.replace(
        res.user?.role === "owner"
          ? "/owner"
          : "/" + (from && nav.includes(from) ? from : "dashboard"),
      );
    } catch (e) {
      if (issue(e).includes("authenticator")) F(true);
      setError(issue(e));
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <section>
        <Brand />
        {recover ? (
          <Recovery enabled={opts.recovery} close={() => R(false)} />
        ) : (
          <form method="post" onSubmit={submit} className="stack">
            <h1>
              {register
                ? site?.registerText || "Create an account"
                : site?.loginText || "Welcome back"}
            </h1>
            <p>
              {register
                ? "Keep all your papers and practice in one place."
                : "Log in to continue your practice."}
            </p>
            {register && (
              <label>
                Name
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={60}
                  autoComplete="name"
                  placeholder="Your name"
                />
              </label>
            )}
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <div className="password">
                <input
                  name="password"
                  required
                  type={visible ? "text" : "password"}
                  minLength={8}
                  maxLength={72}
                  autoComplete={register ? "new-password" : "current-password"}
                  placeholder={
                    register ? "At least 8 characters" : "Your password"
                  }
                />
                <button
                  type="button"
                  aria-label={visible ? "Hide password" : "Show password"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </button>
              </div>
            </label>
            {(verify || factor) && (
              <label>
                {factor
                  ? "Authenticator or recovery code"
                  : "Email code · expires in 10 minutes"}
                <input
                  required
                  type="password"
                  name="code"
                  autoComplete="one-time-code"
                />
              </label>
            )}
            {verify && (
              <button
                className="plain"
                type="button"
                onClick={() => {
                  V(false);
                  setError("Resubmit after 60 seconds for another code.");
                }}
              >
                Request another code
              </button>
            )}
            {!register && (
              <button
                className="plain"
                type="button"
                disabled={!ready}
                onClick={() => R(true)}
              >
                Forgot password?
              </button>
            )}
            {error && <div role="alert">{error}</div>}
            <button className="btn large" disabled={busy || !ready}>
              {busy ? "Please wait…" : register ? "Create account" : "Log in"}
              <ArrowRight />
            </button>
            <p>
              {register ? "Already have an account? " : "New to ExamLens? "}
              <Link href={register ? "/login" : "/register"}>
                {register ? "Log in" : "Create an account"}
              </Link>
            </p>
            {opts.google && (
              <button
                type="button"
                className="btn"
                onClick={() => location.assign("/api/auth/google")}
              >
                Continue with Google
              </button>
            )}
          </form>
        )}
        <Link href="/privacy">Privacy and study data</Link>
      </section>
      <aside>
        <StudyArt />
      </aside>
    </main>
  );
}
