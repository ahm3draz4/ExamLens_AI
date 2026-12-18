"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { type Policy, initial, features, groqModels } from "../lib/policy";
import { api, issue } from "./client";
import { Editor } from "./Editor";
import { ReviewDesk } from "./Reviews";
import { Admin } from "./Admin";
import { Landing } from "./Landing";
import { Theme } from "./Theme";
import type { snapshot } from "../lib/control";
type Data = Awaited<ReturnType<typeof snapshot>>;
const tabs = [
  "Feedback and Reviews",
  "Email and Authentication",
  "Overview",
  "Website Editor",
  "Appearance",
  "AI Control Center",
  "Token Usage",
  "Teaching Configuration",
  "Users and Admins",
  "Academic Content",
  "Feature Controls",
  "Analytics",
  "System Health",
  "Audit Logs",
  "Settings",
];
const sections: Record<string, (keyof Policy)[]> = {
  Appearance: [
    "ink",
    "paper",
    "accent",
    "secondary",
    "font",
    "radius",
    "dark",
    "outline",
    "layout",
  ],
  "AI Control Center": [
    "external",
    "router",
    "groq",
    "primary",
    "fallback",
    "routerModel",
    "quickModel",
    "groqModel",
    "timeout",
    "input",
    "output",
  ],
  "Token Usage": [
    "tokens",
    "studentTokens",
    "requests",
    "studentRequests",
    "warning",
    "concurrent",
  ],
  "Teaching Configuration": [
    "style",
    "academic",
    "depth",
    "level",
    "format",
    "questionPrompt",
    "topicPrompt",
    "rubric",
    "questions",
  ],
  "Email and Authentication": ["sender", "support", "emailLimit", "recovery"],
  "Feature Controls": [
    "fileMB",
    "pages",
    "documents",
    "maintenance",
    "message",
  ],
};
const choices: Record<string, readonly string[]> = {
  primary: ["OpenRouter", "Groq"],
  font: ["Original", "Sans", "Serif"],
  layout: ["Normal", "Compact"],
  level: ["Easy", "Medium", "Hard"],
  groqModel: groqModels,
  quickModel: groqModels,
};
const labels: Record<string, string> = {
  ink: "Primary text",
  paper: "Background",
  secondary: "Secondary text",
  radius: "Corner radius",
  external: "Enable external AI with student consent",
  router: "Allow OpenRouter (free only)",
  routerModel: "Verified zero-price model",
  quickModel: "Groq · question generation and topic patterns",
  groqModel: "Groq · tutoring, math and feedback",
  groq: "Allow Groq",
  tokens: "Daily global token budget",
  studentTokens: "Daily tokens per student",
  requests: "Global calls per day",
  studentRequests: "Calls per student per day",
  input: "Input byte allowance",
  output: "Maximum output tokens",
  timeout: "Timeout in seconds",
  warning: "Warning at %",
  concurrent: "Concurrent calls",
  questions: "Questions per generation",
  fileMB: "Upload MB",
  documents: "Documents per collection",
  pages: "Pages per PDF",
  maintenance: "Maintenance mode",
  message: "Maintenance message",
};
const day = 86400000;
const iso = (t: number) => new Date(t).toISOString().slice(0, 10);
function Bars({ values }: { values: Record<string, number> }) {
  const top = Math.max(1, ...Object.values(values));
  return (
    <div className="stack">
      {Object.entries(values).map(([k, v]) => (
        <div key={k}>
          <div className="row between">
            <span>{k}</span>
            <b>{v}</b>
          </div>
          <div className="bar">
            <div style={{ width: (100 * v) / top + "%" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
export function Owner() {
  const [data, D] = useState<Data>(),
    [p, S] = useState(initial),
    [tab, T] = useState("Overview"),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [search, Q] = useState(""),
    [filter, F] = useState("All"),
    [start, A] = useState(() => iso(Date.now() - 6 * day)),
    [end, E] = useState(() => iso(Date.now())),
    [by, Y] = useState("provider");
  const url =
    "owner?start=" + Date.parse(start) + "&end=" + (Date.parse(end) + day);
  useEffect(() => {
    let active = true;
    api<Data>(url)
      .then((x) => {
        if (active) {
          D(x);
          S(x.config);
        }
      })
      .catch((e) => M(issue(e)));
    return () => {
      active = false;
    };
  }, [url]);
  async function commit(body: object) {
    if (
      !confirm(
        "Apply these changes to the live platform? Changes to roles or access will end the affected session.",
      )
    )
      return;
    B(true);
    try {
      await api("owner", {
        ...body,
        confirm: "CONFIRM",
        revision: data?.revision,
      });
      const x = await api<Data>(url);
      D(x);
      S(x.config);
      M("Changes saved and logged.");
    } catch (e) {
      M(issue(e));
    } finally {
      B(false);
    }
  }
  const users = data?.accounts ?? [],
    events = data?.entries ?? [],
    ai = events.filter((e) => e.provider),
    ops = events.filter((e) => !e.provider && e.target !== "visit"),
    visits = events.filter((e) => e.target === "visit");
  const students = users.filter((u) => u.role === "Student");
  const total = (k: "docs" | "generated" | "written" | "viva" | "exams") =>
    users.reduce((s, u) => s + u[k], 0);
  const within = (n?: number) =>
    !!n && n >= Date.parse(start) && n < Date.parse(end) + day;
  const time = (ms?: number) =>
    ms ? new Date(ms).toLocaleString() : "Unavailable";
  const input = ai.reduce((n, e) => n + (e.input ?? 0), 0),
    output = ai.reduce((n, e) => n + (e.output ?? 0), 0);
  const groups: Record<string, number> = {};
  for (const e of ai) {
    const k =
      by === "day"
        ? iso(e.time)
        : e[by as "provider" | "action" | "actor" | "model"] || "Unknown";
    groups[k] =
      (groups[k] ?? 0) +
      (tab === "Token Usage" ? (e.input ?? 0) + (e.output ?? 0) : 1);
  }
  async function test(endpoint: string) {
    B(true);
    try {
      const result = await api<{ provider?: string; reason?: string }>(
        "owner/" + endpoint,
        endpoint === "probe" ? {} : undefined,
      );
      M(
        endpoint === "probe"
          ? result.provider +
              " · " +
              (result.reason || "Synthetic request completed")
          : JSON.stringify(result),
      );
    } catch (e) {
      M(issue(e));
    } finally {
      B(false);
    }
  }
  return (
    <main className="ownerShell lens">
      <aside className="stack">
        <Link href="/dashboard">← My workspace</Link>
        <h2>Owner Control Center</h2>
        <nav aria-label="Owner controls">
          {tabs.map((t) => (
            <button
              className={t === tab ? "btn" : "plain"}
              key={t}
              onClick={() => {
                T(t);
                M("");
              }}
            >
              {t}
            </button>
          ))}
        </nav>
      </aside>
      <section className="stack">
        <h1>{tab}</h1>
        <div role="status">
          {msg || (!data ? "Loading controls…" : busy ? "Applying…" : "")}
        </div>
        {data && (
          <>
            {[
              "Feedback and Reviews",
              "Email and Authentication",
              "Overview",
              "Analytics",
              "Token Usage",
              "Audit Logs",
              "System Health",
            ].includes(tab) && (
              <div className="row">
                {[1, 7, 30].map((n) => (
                  <button
                    className="plain"
                    key={n}
                    onClick={() => {
                      A(iso(Date.now() - (n - 1) * day));
                      E(iso(Date.now()));
                    }}
                  >
                    {n === 1 ? "Today" : n + " days"}
                  </button>
                ))}
                <label>
                  From UTC
                  <input
                    type="date"
                    value={start}
                    onChange={(e) => A(e.target.value)}
                  />
                </label>
                <label>
                  Through UTC
                  <input
                    type="date"
                    value={end}
                    onChange={(e) => E(e.target.value)}
                  />
                </label>
              </div>
            )}
            {tab === "Overview" && (
              <>
                <p>
                  Current records · up to 1,000 accounts. Activity uses last
                  recorded login. Dates before tracking began are unavailable.
                </p>
                <div className="metrics">
                  {Object.entries({
                    Students: students.length,
                    Admins: users.filter((u) => u.role === "Admin").length,
                    "Recent sign-ins": students.filter((u) => within(u.last))
                      .length,
                    "New accounts": users.filter((u) => within(u.created))
                      .length,
                  }).map(([k, v]) => (
                    <div className="panel" key={k}>
                      {k}
                      <strong>{v}</strong>
                    </div>
                  ))}
                </div>
                <section className="panel stack">
                  <h2>Saved learning activity</h2>
                  <Bars
                    values={{
                      "Study documents": total("docs"),
                      "Past papers": data.usage.papers,
                      "Generated questions": total("generated"),
                      "Written answers": total("written"),
                      "Viva answers": total("viva"),
                      "Mock and quiz results": total("exams"),
                    }}
                  />
                </section>
              </>
            )}
            {[
              "Feedback and Reviews",
              "Email and Authentication",
              "Overview",
              "Analytics",
              "AI Control Center",
              "Token Usage",
              "System Health",
            ].includes(tab) && (
              <section className="panel stack">
                <h2>Application telemetry</h2>
                <p>
                  {visits.length} recorded page views ·{" "}
                  {new Set(visits.map((e) => e.actor)).size} browser tab
                  sessions ·{" "}
                  {visits.filter((e) => e.result.startsWith("small")).length}{" "}
                  small screen ·{" "}
                  {visits.filter((e) => e.result.startsWith("large")).length}{" "}
                  large screen ·{" "}
                  {visits.filter((e) => e.result.endsWith("external")).length}{" "}
                  external referrals
                </p>
                <p>
                  Unique people, conversion and duration unavailable.
                  First-party counts can include automation.
                </p>
                {Array.from(new Set(visits.map((e) => e.action))).map((k) => (
                  <div key={k}>
                    {k}{" "}
                    <meter
                      value={visits.filter((e) => e.action === k).length}
                      max={visits.length}
                    />{" "}
                    {visits.filter((e) => e.action === k).length}
                  </div>
                ))}
                <p>
                  Student snapshot · {students.filter((u) => u.verified).length}
                  /{students.length} verified ·{" "}
                  {students.filter((u) => u.google).length} Google ·{" "}
                  {students.filter((u) => !u.google).length} password ·{" "}
                  {students.filter((u) => u.returning).length} with multiple
                  recorded sign-ins
                </p>
                <p>
                  {ai.filter((e) => e.result === "HTTP 429").length} recorded AI
                  rate limits · {data.mailRemaining} daily email reservations
                  remaining
                </p>
                <p>
                  Today (UTC) · {data.budget.calls}/{data.config.requests}{" "}
                  requests and {data.budget.tokens}/{data.config.tokens} tokens
                  reserved. Reservations include failed attempts and can exceed
                  reported consumption.
                </p>
                {100 *
                  Math.max(
                    data.budget.calls / data.config.requests,
                    data.budget.tokens / data.config.tokens,
                  ) >=
                  data.config.warning && (
                  <strong role="alert">
                    Daily AI budget warning threshold reached.
                  </strong>
                )}
                <small>
                  Up to 2,000 recent events · 90-day retention. External tokens
                  come from API responses. Provider-wide quotas, storage bytes
                  and complete historical sessions are unavailable.
                </small>
                <p>
                  {ai.length} recorded calls ·{" "}
                  {ai.length
                    ? Math.round(
                        (ai.filter((e) => e.result === "success").length /
                          ai.length) *
                          100,
                      ) +
                      "% success · " +
                      Math.round(
                        ai.reduce((s, e) => s + (e.ms ?? 0), 0) / ai.length,
                      ) +
                      " ms mean"
                    : "No recent calls"}{" "}
                  · {ai.filter((e) => e.cache).length} cache hits
                </p>
                <p>
                  {ai.some((e) => e.input !== undefined)
                    ? input + " input / " + output + " output tokens"
                    : "No provider token counts available"}
                </p>
                <p>
                  {ai.filter((e) => e.fallback && !e.cache).length} fallback
                  requests. Gemini disabled. OpenRouter requires a zero-price
                  catalog match and disallows paid routing.
                </p>
                {["ExamLens", "OpenRouter", "Groq"].map((provider) => (
                  <div key={provider} className="line">
                    {provider} ·{" "}
                    {provider === "ExamLens"
                      ? "Core service"
                      : data.bindings[provider as "OpenRouter" | "Groq"]
                        ? "Binding detected"
                        : "No confirmed free binding"}{" "}
                    ·{" "}
                    {
                      ai.filter((e) => e.provider === provider && !e.cache)
                        .length
                    }{" "}
                    requests ·{" "}
                    {
                      ai.filter(
                        (e) =>
                          e.provider === provider && e.result !== "success",
                      ).length
                    }{" "}
                    errors ·{" "}
                    {ai
                      .filter((e) => e.provider === provider)
                      .reduce(
                        (n, e) => n + (e.input || 0) + (e.output || 0),
                        0,
                      )}{" "}
                    reported tokens · Last success{" "}
                    {time(
                      ai.find(
                        (e) =>
                          e.provider === provider && e.result === "success",
                      )?.time,
                    )}
                  </div>
                ))}
                <label>
                  Group {tab === "Token Usage" ? "reported tokens" : "requests"}{" "}
                  by
                  <select value={by} onChange={(e) => Y(e.target.value)}>
                    {["provider", "model", "action", "actor", "day"].map(
                      (x) => (
                        <option key={x}>{x}</option>
                      ),
                    )}
                  </select>
                </label>
                <Bars values={groups} />
                {ai
                  .filter((e) => e.result !== "success")
                  .slice(0, 8)
                  .map((e, i) => (
                    <small key={i}>
                      {time(e.time)} · {e.action} · {e.result}
                    </small>
                  ))}
              </section>
            )}
            {tab === "System Health" && (
              <section className="panel stack">
                Site and database responded · Revision {data.version}
                <button
                  className="btn"
                  disabled={busy}
                  onClick={() => test("health")}
                >
                  Check storage and inference
                </button>
              </section>
            )}
            {tab === "AI Control Center" && (
              <button
                className="plain"
                disabled={busy}
                onClick={() => test("probe")}
              >
                Run synthetic provider check
              </button>
            )}
            {tab === "Users and Admins" && (
              <>
                <div className="row">
                  <input
                    aria-label="Find account"
                    placeholder="Name or account ID"
                    value={search}
                    onChange={(e) => Q(e.target.value)}
                  />
                  <select
                    aria-label="Role"
                    value={filter}
                    onChange={(e) => F(e.target.value)}
                  >
                    {["All", "Owner", "Admin", "Student"].map((role) => (
                      <option key={role}>{role}</option>
                    ))}
                  </select>
                </div>
                {users
                  .filter(
                    (u) =>
                      (filter === "All" || u.role === filter) &&
                      (u.name + " " + u.id)
                        .toLowerCase()
                        .includes(search.toLowerCase()),
                  )
                  .map((u) => (
                    <article key={u.id} className="panel stack">
                      <h3>
                        {u.name} · {u.role}
                      </h3>
                      <small>
                        {u.id} · {u.disabled ? "Suspended" : "Enabled"} · Last
                        login {time(u.last)}
                      </small>
                      <p>
                        {u.written + u.viva} attempts · {u.docs} study materials
                      </p>
                      {u.role !== "Owner" && (
                        <fieldset className="row" disabled={busy}>
                          {["role", "revoke", "suspend"].map((op, i) => (
                            <button
                              className="plain"
                              key={op}
                              onClick={() =>
                                commit({
                                  id: u.id,
                                  op,
                                  value:
                                    op === "role"
                                      ? u.role !== "Admin"
                                      : !u.disabled,
                                })
                              }
                            >
                              {
                                [
                                  u.role === "Admin"
                                    ? "Remove admin"
                                    : "Grant admin",
                                  "End session",
                                  u.disabled ? "Reactivate" : "Suspend",
                                ][i]
                              }
                            </button>
                          ))}
                          <form
                            className="row"
                            onSubmit={(e) => {
                              e.preventDefault();
                              void commit({
                                id: u.id,
                                op: "limit",
                                value: Number(
                                  new FormData(e.currentTarget).get("cap"),
                                ),
                              });
                            }}
                          >
                            <label>
                              External calls per day
                              <input
                                type="number"
                                required
                                name="cap"
                                defaultValue={u.cap ?? p.studentRequests}
                                min={0}
                                max={50}
                              />
                            </label>
                            <button>Set limit</button>
                          </form>
                        </fieldset>
                      )}
                    </article>
                  ))}
              </>
            )}
            {(tab === "Overview" || tab === "Feedback and Reviews") && (
              <ReviewDesk
                start={start}
                end={end}
                summary={tab === "Overview"}
              />
            )}
            {tab === "Website Editor" && <Editor owner />}
            {tab === "Academic Content" && <Admin />}
            {tab === "Email and Authentication" && (
              <section className="panel stack">
                <h2>{data.emailProvider}</h2>
                <p>
                  Provider acceptance does not confirm delivery. Delivery
                  receipts unavailable.
                </p>
                {Array.from(
                  new Set(
                    events
                      .filter((e) => e.target === "mail")
                      .map((e) => e.action + " " + e.result),
                  ),
                ).map((s) => (
                  <p key={s}>
                    {s} ·{" "}
                    {
                      events.filter((e) => e.action + " " + e.result === s)
                        .length
                    }
                  </p>
                ))}
                <button
                  className="btn"
                  disabled={data.emailProvider === "Unavailable"}
                  onClick={() =>
                    api("owner/mail", {})
                      .then(() => M("Test accepted for sender address."))
                      .catch((e) => M(issue(e)))
                  }
                >
                  Test sender address
                </button>
              </section>
            )}
            {sections[tab] && (
              <fieldset className="stack panel" disabled={busy}>
                <legend>Live settings</legend>
                <div className="lensGrid">
                  {sections[tab].map((k) => {
                    const v = p[k],
                      label = labels[k] || k.replace(/[A-Z]/g, (x) => " " + x);
                    const set = (v: unknown) => S({ ...p, [k]: v });
                    return (
                      <label key={k}>
                        {label}
                        {k === "routerModel" ? (
                          <select
                            value={p.routerModel}
                            disabled={!data.routerModels.length}
                            onChange={(e) => set(e.target.value)}
                          >
                            <option value="">No free model selected</option>
                            {data.routerModels.map((model) => (
                              <option key={model}>{model}</option>
                            ))}
                          </select>
                        ) : typeof v === "boolean" ? (
                          <input
                            type="checkbox"
                            checked={v}
                            onChange={(e) => set(e.target.checked)}
                          />
                        ) : choices[k] ? (
                          <select
                            value={String(v)}
                            onChange={(e) => set(e.target.value)}
                          >
                            {choices[k].map((x) => (
                              <option key={x}>{x}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type={
                              typeof v === "number"
                                ? "number"
                                : String(v).startsWith("#")
                                  ? "color"
                                  : "text"
                            }
                            value={String(v)}
                            onChange={(e) =>
                              set(
                                typeof v === "number"
                                  ? +e.target.value
                                  : e.target.value,
                              )
                            }
                          />
                        )}
                      </label>
                    );
                  })}
                </div>
                {tab === "Teaching Configuration" && (
                  <>
                    <h3>Relative evidence weights</h3>
                    {(
                      Object.keys(p.weights) as (keyof Policy["weights"])[]
                    ).map((k) => (
                      <label key={k}>
                        {k}
                        <input
                          type="number"
                          min={1}
                          max={100}
                          value={p.weights[k]}
                          onChange={(e) =>
                            S({
                              ...p,
                              weights: { ...p.weights, [k]: +e.target.value },
                            })
                          }
                        />
                      </label>
                    ))}
                  </>
                )}
                {tab === "Feature Controls" && (
                  <div className="lensGrid">
                    {features.map((f) => (
                      <label key={f}>
                        <input
                          type="checkbox"
                          checked={!p.disabled.includes(f)}
                          onChange={(e) =>
                            S({
                              ...p,
                              disabled: e.target.checked
                                ? p.disabled.filter((v) => v !== f)
                                : [...p.disabled, f],
                            })
                          }
                        />{" "}
                        Enable {f}
                      </label>
                    ))}
                  </div>
                )}
                {tab === "Appearance" && (
                  <>
                    {(["how", "modes", "faq"] as const).map((k) => (
                      <div key={k} className="row">
                        <label>
                          <input
                            type="checkbox"
                            checked={p.sections.includes(k)}
                            onChange={(e) =>
                              S({
                                ...p,
                                sections: e.target.checked
                                  ? [...p.sections, k]
                                  : p.sections.filter((x) => x !== k),
                              })
                            }
                          />
                          {k}
                        </label>
                        <button
                          className="plain"
                          onClick={() =>
                            S({
                              ...p,
                              sections: [
                                k,
                                ...p.sections.filter((x) => x !== k),
                              ],
                            })
                          }
                        >
                          Move first
                        </button>
                      </div>
                    ))}
                    <details>
                      <summary>Preview appearance</summary>
                      <div className="preview">
                        <Theme policy={p}>
                          <Landing order={p.sections} />
                        </Theme>
                      </div>
                    </details>
                  </>
                )}
                <div className="row">
                  <button
                    className="btn"
                    onClick={() => commit({ op: "save", value: p })}
                  >
                    Save all settings
                  </button>
                  <button className="plain" onClick={() => S(data.config)}>
                    Discard edits
                  </button>
                  <button className="plain" onClick={() => S(initial)}>
                    Load defaults
                  </button>
                </div>
              </fieldset>
            )}
            {["Audit Logs", "Overview"].includes(tab) && (
              <section className="panel stack">
                <h2>Administrative activity</h2>
                {ops.slice(0, tab === "Overview" ? 5 : 2000).map((e, i) => (
                  <div key={i} className="line">
                    {time(e.time)} · {e.action} · {e.target} · {e.result}
                    <br />
                    <small>{e.actor}</small>
                  </div>
                ))}
              </section>
            )}
            {tab === "Settings" && (
              <section className="panel stack">
                <a
                  download="configuration.json"
                  href={
                    "data:application/json;charset=UTF-8," +
                    encodeURIComponent(
                      JSON.stringify(
                        {
                          config: data.config,
                          totals: data.usage,
                          requests: ai.length,
                          input,
                          output,
                        },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  Export configuration and totals
                </a>
                <h2>Configuration history</h2>
                <p>Current version {data.revision}</p>
                {data.history.map((v, i) => (
                  <details key={i}>
                    <summary>Version {data.revision - i - 1}</summary>
                    <pre>{JSON.stringify(v, null, 2)}</pre>
                    <button
                      className="btn"
                      onClick={() => commit({ op: "restore", value: i })}
                    >
                      Restore version
                    </button>
                  </details>
                ))}
              </section>
            )}
          </>
        )}
      </section>
    </main>
  );
}
