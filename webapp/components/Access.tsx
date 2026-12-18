"use client";
import { useState, type FormEvent } from "react";
import { api, issue } from "./client";
export function Recovery({
  enabled,
  close,
}: {
  enabled: boolean;
  close: () => void;
}) {
  const [step, set] = useState("forgot"),
    [email, E] = useState(""),
    [msg, M] = useState(""),
    [busy, B] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    B(true);
    try {
      await api("auth/" + step, {
        ...Object.fromEntries(new FormData(e.currentTarget)),
        email,
      });
      if (step === "reset") {
        location.replace("/login?reset=done");
        return;
      }
      set(step === "forgot" ? "verify" : "reset");
      M(
        step === "forgot"
          ? "If eligible, check your inbox. Codes expire in ten minutes."
          : "Choose a new password within five minutes.",
      );
    } catch (err) {
      M(issue(err));
    } finally {
      B(false);
    }
  }
  return (
    <form key={step} className="stack" onSubmit={submit} method="post">
      <h1>Recover access</h1>
      {enabled ? (
        <>
          <label>
            Email
            <input
              required
              type="email"
              value={email}
              readOnly={step !== "forgot"}
              onChange={(e) => E(e.target.value)}
            />
          </label>
          {step === "verify" && (
            <label>
              Six-digit code
              <input
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                required
              />
            </label>
          )}
          {step === "reset" &&
            ["password", "confirm"].map((k) => (
              <label key={k}>
                {k === "confirm" ? "Confirm new password" : "New password"}
                <input
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  name={k}
                />
              </label>
            ))}
          <button className="btn" disabled={busy}>
            {step === "forgot"
              ? "Send code"
              : step === "verify"
                ? "Verify code"
                : "Save password"}
          </button>
          {step === "verify" && (
            <button
              type="button"
              onClick={() => {
                set("forgot");
                M("Please wait 60 seconds before resending.");
              }}
            >
              Request another code
            </button>
          )}
        </>
      ) : (
        <p>
          Email recovery is unavailable. Use Feedback to contact support. Never
          include a password or code.
        </p>
      )}
      <p>
        Staff accounts require administrator assistance.{" "}
        <a href="https://accounts.google.com/signin/recovery">
          Recover a Google account
        </a>
      </p>
      <p role="status">{msg}</p>
      <button className="plain" type="button" onClick={close}>
        Back to login
      </button>
    </form>
  );
}
export function Security({ active }: { active: boolean }) {
  const [setup, S] = useState(""),
    [codes, C] = useState<string[]>([]),
    [error, E] = useState("");
  return (
    <form
      className="panel stack"
      method="post"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = e.currentTarget;
        try {
          const r = await api<{ setup?: string; codes?: string[] }>("factor", {
            op: active ? "confirm" : setup ? "finish" : "begin",
            ...Object.fromEntries(new FormData(f)),
          });
          f.reset();
          S(r.setup || "");
          C(r.codes || []);
          E(active ? "Confirmed for 10 minutes." : "");
        } catch (err) {
          E(issue(err));
        }
      }}
    >
      <h2>Authenticator security</h2>
      {codes.length ? (
        <>
          <p>
            Enabled. Store these single-use recovery codes privately now. They
            will not appear again.
          </p>
          <code>{codes.join(" ")}</code>
        </>
      ) : (
        <>
          {setup && (
            <p>
              Add this private setup key to your authenticator using time-based
              codes. <code>{setup}</code>
            </p>
          )}
          {setup || active ? (
            <label>
              Authenticator {active ? "or recovery " : ""}code
              <input
                name="code"
                type="password"
                autoComplete="one-time-code"
                required
              />
            </label>
          ) : (
            <label>
              Current password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
          )}
          <button className="btn">
            {active
              ? "Confirm sensitive access"
              : setup
                ? "Complete enrollment"
                : "Set up authenticator"}
          </button>
        </>
      )}
      <p role="status">{error}</p>
    </form>
  );
}
