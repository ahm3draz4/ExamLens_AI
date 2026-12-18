"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { type Policy, initial, features, groqModels } from "../lib/policy";
import { api, issue } from "./client";
import { Editor } from "./Editor";
import { ReviewDesk } from "./Reviews";
import { Security } from "./Access";
import { Insights } from "./Insights";
import { portal } from "../lib/portal";
import {
  Menu,
  Sun,
  Moon,
  ExternalLink,
  LayoutDashboard,
  ChartLine,
  Brain,
  Cpu,
  Users,
  Star,
  Flag,
  BookOpen,
  PenLine,
  Palette,
  Mail,
  Sliders,
  ShieldCheck,
  Activity,
  History,
  Settings,
} from "lucide-react";
import { AdminSummary } from "./Admin";
import { Landing } from "./Landing";
import { Theme } from "./Theme";
import type { snapshot } from "../lib/control";
type Data = Awaited<ReturnType<typeof snapshot>>;
const icons = [
  LayoutDashboard,
  ChartLine,
  Brain,
  Cpu,
  Users,
  Star,
  Flag,
  BookOpen,
  PenLine,
  Palette,
  Mail,
  Sliders,
  ShieldCheck,
  Activity,
  History,
  Settings,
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
  "AI Models": [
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
  "Email Services": ["sender", "support", "emailLimit", "recovery"],
  "Feature Controls": [],
  Settings: [
    "style",
    "academic",
    "depth",
    "level",
    "format",
    "questionPrompt",
    "topicPrompt",
    "rubric",
    "questions",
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
export function Owner({ tab }: { tab: string }) {
  const [collapsed, collapse] = useState(false),
    [dark, theme] = useState(false),
    [loading, loadingSet] = useState(true);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      collapse(
        window.innerWidth < 900 || localStorage.getItem("oc-nav") === "1",
      );
      theme(localStorage.getItem("oc-theme") === "dark");
    });
    return () => cancelAnimationFrame(frame);
  }, []);
  const [data, D] = useState<Data>(),
    [p, S] = useState(initial),
    [msg, M] = useState(""),
    [busy, B] = useState(false),
    [search, Q] = useState(""),
    [filter, F] = useState("All"),
    [start, A] = useState(() => iso(Date.now() - 6 * day)),
    [end, E] = useState(() => iso(Date.now())),
    [refresh, reload] = useState(0);
  const url =
    "owner?start=" +
    Date.parse(start) +
    "&end=" +
    (Date.parse(end) + day) +
    (tab === "AI Models" ? "&models=1" : "") +
    "&view=" +
    encodeURIComponent(tab);
  useEffect(() => {
    let active = true;
    const timer = setTimeout(() => {
      if (
        !start ||
        !end ||
        end < start ||
        Date.parse(end) - Date.parse(start) >= 90 * day
      ) {
        M(
          "Choose a valid range of one to 90 days. Displaying the last loaded results.",
        );
        loadingSet(false);
        return;
      }
      loadingSet(true);
      M("");
      api<Data>(url)
        .then((x) => {
          if (active) {
            D(x);
            S(x.config);
          }
        })
        .catch((e) => {
          if (active) {
            M(issue(e));
          }
        })
        .finally(() => {
          if (active) loadingSet(false);
        });
    }, 125);
    return () => {
      clearTimeout(timer);
      active = false;
    };
  }, [url, refresh, start, end]);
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
    ops = events.filter((e) => !e.provider);
  const time = (ms?: number) =>
    ms ? new Date(ms).toLocaleString() : "Unavailable";
  async function test(endpoint: string, provider?: string) {
    B(true);
    try {
      const result = await api<{ provider?: string; reason?: string }>(
        "owner/" + endpoint,
        endpoint === "probe" ? { provider } : undefined,
      );
      if (endpoint === "probe") D(await api<Data>(url));
      M(
        endpoint === "probe"
          ? result.provider +
              " · " +
              (result.reason || "Synthetic request completed")
          : Object.entries(result)
              .map(
                ([k, v]) =>
                  k +
                  " · " +
                  (typeof v === "boolean" ? (v ? "online" : "unreachable") : v),
              )
              .join(" / "),
      );
    } catch (e) {
      M(issue(e));
    } finally {
      B(false);
    }
  }
  return (
    <main
      className={
        "ownerShell lens oc" +
        (collapsed ? " folded" : "") +
        (dark ? " nightPortal" : "")
      }
    >
      <aside>
        <div className="ocBrand">
          <span>EL</span>
          {!collapsed && "ExamLens AI"}
        </div>
        <nav aria-label="Owner controls">
          {Object.entries(portal).map(([slug, t], i) => {
            const Icon = icons[i];
            return (
              <Link
                prefetch={false}
                href={slug === "overview" ? "/owner" : "/owner/" + slug}
                key={slug}
                title={t}
                aria-label={t}
                aria-current={tab === t ? "page" : undefined}
              >
                <Icon size={17} />
                {!collapsed && t}
              </Link>
            );
          })}
        </nav>
      </aside>
      <section className="stack">
        <header className="ocTop">
          <button
            aria-label="Toggle navigation"
            aria-expanded={!collapsed}
            onClick={() => {
              localStorage.setItem("oc-nav", collapsed ? "0" : "1");
              collapse(!collapsed);
            }}
          >
            <Menu size={22} />
          </button>
          <strong>Owner Control Center</strong>
          <Link href="/" target="_blank" rel="noopener">
            View Website <ExternalLink size={15} />
          </Link>
          <button
            aria-label="Toggle color theme"
            onClick={() => {
              localStorage.setItem("oc-theme", dark ? "light" : "dark");
              theme(!dark);
            }}
          >
            {dark ? <Sun size={19} /> : <Moon size={19} />}
          </button>
          <details>
            <summary>{data?.self.name || "Owner"}</summary>
            <div className="panel stack">
              <Link href="/owner/security">Security</Link>
              <Link href="/owner/settings">Settings</Link>
              <button
                onClick={async () => {
                  try {
                    await api("auth/logout", {});
                    location.replace("/login");
                  } catch (e) {
                    M(issue(e));
                  }
                }}
              >
                Log out
              </button>
            </div>
          </details>
        </header>
        <h1>{tab}</h1>
        <div role="status">
          {msg || (loading ? "Loading controls…" : busy ? "Applying…" : "")}
        </div>
        {!data && !loading && (
          <button className="plain" onClick={() => reload(refresh + 1)}>
            Retry
          </button>
        )}
        {data && (
          <>
            {[
              "Overview",
              "Analytics",
              "AI Models",
              "Token Usage",
              "Audit Logs",
              "Visitor Feedback",
              "Academic Issues",
              "Email Services",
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
                <button className="plain" onClick={() => reload(refresh + 1)}>
                  Refresh
                </button>
              </div>
            )}
            {(data.truncated || data.accountsLimited) && (
              <strong role="alert">
                Partial data. Up to 20,000 events and 1,000 accounts. Narrow the
                date range.
              </strong>
            )}
            {!loading && (
              <Insights data={data} tab={tab} start={start} end={end} />
            )}
            {tab === "Security" && (
              <>
                <Security active={data.self.factor} />
                <p>
                  Only your account can manage this portal. After enrollment,
                  confirm sensitive changes every ten minutes. A new login ends
                  your previous session.
                </p>
              </>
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
            {tab === "AI Models" && (
              <div className="row">
                {(["Groq", "OpenRouter"] as const).map((k) => (
                  <button
                    className="btn"
                    key={k}
                    disabled={
                      busy ||
                      !data.bindings[k] ||
                      !data.config.external ||
                      !(k === "Groq"
                        ? data.config.groq
                        : data.config.router && data.config.routerModel)
                    }
                    onClick={() => test("probe", k)}
                  >
                    Test {k}
                  </button>
                ))}
              </div>
            )}
            {tab === "Users and Administrators" && (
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
            {[
              "Overview",
              "Analytics",
              "Visitor Feedback",
              "Academic Issues",
            ].includes(tab) && (
              <ReviewDesk
                start={start}
                end={end}
                summary={["Overview", "Analytics"].includes(tab)}
                academic={tab === "Academic Issues"}
              />
            )}
            {tab === "Website Editor" && <Editor owner />}
            {tab === "Academic Content" && <AdminSummary />}
            {tab === "Email Services" && (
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
            {tab === "Settings" && (
              <section className="panel stack">
                <h2>ExamLens AI</h2>
                <p>
                  Production settings ·{" "}
                  {typeof location !== "undefined" ? location.hostname : ""} ·
                  Revision {data.revision}
                </p>
                <label>
                  <input
                    type="checkbox"
                    checked={!data.self.muted}
                    onChange={async (e) => {
                      try {
                        await api("organize", {
                          op: "mute",
                          value: !e.target.checked,
                        });
                        D({
                          ...data,
                          self: { ...data.self, muted: !data.self.muted },
                        });
                        M("Notification preference saved.");
                      } catch (e) {
                        M(issue(e));
                      }
                    }}
                  />{" "}
                  Receive account notifications
                </label>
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
                            disabled={
                              !data.routerModels.length && !p.routerModel
                            }
                            onChange={(e) => set(e.target.value)}
                          >
                            <option value="">No free model selected</option>
                            {Array.from(
                              new Set([...data.routerModels, p.routerModel]),
                            )
                              .filter(Boolean)
                              .map((model) => (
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
                {tab === "Settings" && (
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
                {["Feature Controls", "Settings"].includes(tab) && (
                  <div className="lensGrid">
                    {features
                      .filter(
                        (f) => (f === "registration") === (tab === "Settings"),
                      )
                      .map((f) => (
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
                  <button
                    className="plain"
                    onClick={() =>
                      S({
                        ...p,
                        ...Object.fromEntries(
                          sections[tab].map((k) => [k, initial[k]]),
                        ),
                      })
                    }
                  >
                    Reset fields
                  </button>
                </div>
              </fieldset>
            )}
            {tab === "Overview" && (
              <section className="panel stack">
                <h2>Recent activity</h2>
                {!ops.length && <p>No activity in this range.</p>}
                {ops.slice(0, 5).map((e, i) => (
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
                        },
                        null,
                        2,
                      ),
                    )
                  }
                >
                  Export configuration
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
