"use client";

import { useState, type FormEvent } from "react";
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
  const [visible, setVisible] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const values = Object.fromEntries(new FormData(event.currentTarget));
      await api(register ? "auth/register" : "auth/login", values);
      const from = new URLSearchParams(location.search).get("from");
      location.replace("/" + (from && nav.includes(from) ? from : "dashboard"));
    } catch (e) {
      setError(issue(e));
      setBusy(false);
    }
  }
  return (
    <main className="auth">
      <section>
        <Brand />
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
        </form>
        <Link href="/privacy">Privacy and study data</Link>
      </section>
      <aside>
        <StudyArt />
      </aside>
    </main>
  );
}
