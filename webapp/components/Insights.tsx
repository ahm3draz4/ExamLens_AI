import { useEffect, useState } from "react";
import type { snapshot } from "../lib/control";
import { api, issue } from "./client";
type Data = Awaited<ReturnType<typeof snapshot>>;
type Event = Data["entries"][number];
type Pair = [string, number];
const na = "Unavailable";
const pct = (a: number, b: number) =>
  b ? ((100 * a) / b).toFixed(1) + "%" : na;
function Cards({ items }: { items: Record<string, string | number | null> }) {
  return (
    <div className="ocCards">
      {Object.entries(items).map(([name, n]) => (
        <div key={name}>
          <span>{name}</span>
          <strong>{n === null ? na : n.toLocaleString()}</strong>
        </div>
      ))}
    </div>
  );
}
function Bars({ name, pairs }: { name: string; pairs: Pair[] }) {
  const top = Math.max(1, ...pairs.map((p) => p[1]));
  return (
    <section className="panel stack">
      <h2>{name}</h2>
      {!pairs.length && <small>No recorded events</small>}
      {pairs.slice(0, 12).map(([label, n]) => (
        <div key={label}>
          <div className="row between">
            <span>{label}</span>
            <b>{n.toLocaleString()}</b>
          </div>
          <div className="ocBar">
            <i style={{ width: (100 * n) / top + "%" }} />
          </div>
        </div>
      ))}
    </section>
  );
}
function Trend({ pairs }: { pairs: Pair[] }) {
  const max = Math.max(1, ...pairs.map((p) => p[1]));
  const points = pairs.map(([, n], i) => [
    pairs.length === 1 ? 300 : 10 + (i * 580) / (pairs.length - 1),
    135 - (120 * n) / max,
  ]);
  return (
    <section className="panel stack">
      <div className="row between">
        <h2>Daily page views</h2>
        <small>Peak {Math.max(0, ...pairs.map((p) => p[1]))}</small>
      </div>
      <svg
        viewBox="0 0 600 150"
        role="img"
        aria-label={pairs.map((p) => p.join(": ")).join(", ")}
      >
        {[15, 55, 95, 135].map((y) => (
          <path key={y} d={"M10 " + y + "h580"} stroke="var(--line)" />
        ))}
        <polyline
          points={points.map((p) => p.join(",")).join(" ")}
          stroke="var(--signal)"
          strokeWidth="3"
          fill="none"
        />
        {points.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={pairs.length > 31 ? 2 : 4}
            fill="var(--signal)"
          >
            <title>{pairs[i].join(" · ")}</title>
          </circle>
        ))}
      </svg>
      <div className="row between">
        <small>{pairs[0]?.[0]}</small>
        <small>{pairs.at(-1)?.[0]}</small>
      </div>
    </section>
  );
}
function Table({
  head,
  rows,
}: {
  head: string[];
  rows: (string | number)[][];
}) {
  const [q, set] = useState("");
  const result = rows.filter((row) =>
    row.join(" ").toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div className="panel stack">
      <input
        aria-label="Search table"
        placeholder="Search table"
        value={q}
        onChange={(e) => set(e.target.value)}
      />
      <div style={{ overflowX: "auto" }}>
        <table>
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {result.slice(0, 200).map((row, i) => (
              <tr key={i}>
                {row.map((v, j) => (
                  <td key={j}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        {result.length
          ? result.length + " matches · first 200 shown"
          : "No matching records"}
      </small>
    </div>
  );
}
function Health() {
  const [state, set] = useState("Checking services…");
  useEffect(() => {
    api<{ storage: boolean; inference: boolean }>("owner/health")
      .then((r) =>
        set(
          "Storage " +
            (r.storage ? "online" : "unreachable") +
            " · Inference " +
            (r.inference ? "online" : "unreachable"),
        ),
      )
      .catch((e) => set(issue(e)));
  }, []);
  return (
    <section className="panel">
      <h2>Service health</h2>
      <p>Database online · {state}</p>
    </section>
  );
}
const reported = (rows: Event[], field: "input" | "output") =>
  rows.some((e) => typeof e[field] === "number")
    ? rows.reduce((s, e) => s + (e[field] ?? 0), 0)
    : rows.length
      ? null
      : 0;
function tokens(rows: Event[]) {
  const i = reported(rows, "input"),
    o = reported(rows, "output");
  return i === null || o === null ? null : i + o;
}
export function Insights({
  data,
  tab,
  start,
  end,
}: {
  data: Data;
  tab: string;
  start: string;
  end: string;
}) {
  const [group, set] = useState("Provider");
  const x = data.insights,
    events = data.entries;
  const gen = events.filter((e) => e.target === "generation" && !e.blocked);
  const calls = gen.filter((e) => !e.cache);
  const students = data.accounts.filter((a) => a.role === "Student");
  const ids = new Map(
    students.map((s) => [s.id, s.name + " · " + s.id.slice(0, 8)]),
  );
  const errors = calls.filter((e) => e.result !== "success");
  const trend = <Trend pairs={x.trend} />;
  const missing = calls.filter(
    (e) => typeof e.input !== "number" || typeof e.output !== "number",
  ).length;
  const totals = (
    <small>
      UTC · Provider-reported generation tokens only. {missing} calls lack
      complete usage. Provider-wide quotas unavailable.
    </small>
  );
  if (tab === "Overview")
    return (
      <>
        <Cards
          items={{
            "Unique visitor browsers": x.visitors,
            "Page views": x.views,
            "Registered students · now": students.length,
            "Active students": x.active,
            "New students": students.filter(
              (s) =>
                s.created &&
                s.created >= Date.parse(start) &&
                s.created < Date.parse(end) + 86400000,
            ).length,
            "AI requests": events.filter(
              (e) => e.provider && !e.cache && !e.blocked,
            ).length,
            "Reported tokens": tokens(calls),
            "PDF uploads": x.uploads,
            "Questions generated": x.generated,
            "Completed practice": x.practice,
            "Stored PDFs · now": students.reduce((s, a) => s + a.docs, 0),
            "Saved questions · now": students.reduce(
              (s, a) => s + a.generated,
              0,
            ),
          }}
        />
        {totals}
        <div className="ocPair">
          {trend}
          <Bars name="Student activity" pairs={x.features} />
        </div>
        <Health />
      </>
    );
  if (tab === "Analytics")
    return (
      <>
        <Cards
          items={{
            "Page views": x.views,
            "Unique browsers": x.visitors,
            "Returning browsers": x.returning,
            "Registration conversion":
              x.conversion === null ? na : x.conversion.toFixed(1) + "%",
            "Mean visible time":
              x.seconds === null ? na : Math.round(x.seconds) + " s",
            "Measured sessions": x.measured,
            "Active students": x.active,
            "Practice completions": x.practice,
          }}
        />
        <small>
          Distinct first-party browser IDs, not people. Returning means multiple
          tab sessions in this range. Conversion measures linked signups.
          Visible time excludes hidden tabs and unmeasured sessions. Practice
          counts submitted written answers, viva answers and saved mock exams.
          Tracking starts on deployment.
        </small>
        <div className="ocPair">
          {trend}
          <Bars name="Student activity" pairs={x.features} />
          <Bars name="Screen distribution" pairs={x.devices} />
          <Bars name="Referral sources" pairs={x.sources} />
        </div>
        <Table head={["Popular pages", "Views"]} rows={x.pages} />
        <Table
          head={[
            "Student",
            "Saved PDFs",
            "Questions",
            "Written",
            "Viva",
            "Exams",
          ]}
          rows={students.map((a) => [
            a.name,
            a.docs,
            a.generated,
            a.written,
            a.viva,
            a.exams,
          ])}
        />
      </>
    );
  if (tab === "AI Models")
    return (
      <>
        <section className="panel stack">
          <h2>Published routing</h2>
          {Object.entries(data.routing).map(([k, list]) => (
            <div key={k}>
              <b>
                {k === "Teach"
                  ? "Teaching, math and grading"
                  : "Preparation and topics"}
              </b>
              <p>
                {list.map((r) => r.provider + " · " + r.model).join(" → ") ||
                  "Local retrieval"}
              </p>
            </div>
          ))}
          <small>
            Gemini disabled. OpenRouter requires zero pricing and disallows paid
            fallback. Connection tests use saved settings and count toward
            budgets.
          </small>
        </section>
        <Table
          head={[
            "Provider",
            "Connection",
            "Calls",
            "Success",
            "Errors",
            "Mean latency",
            "Last response",
          ]}
          rows={["Groq", "OpenRouter", "ExamLens"].map((k) => {
            const rows = events.filter(
                (e) => e.provider === k && !e.cache && !e.blocked,
              ),
              ok = rows.filter((e) => e.result === "success").length,
              timed = rows.filter((e) => typeof e.ms === "number");
            return [
              k,
              k === "ExamLens"
                ? "Internal"
                : !data.bindings[k as "Groq" | "OpenRouter"]
                  ? "Unbound"
                  : rows.length
                    ? rows[0].result === "success"
                      ? "Responded"
                      : "Check error"
                    : "Bound · untested",
              rows.length,
              pct(ok, rows.length),
              pct(rows.length - ok, rows.length),
              timed.length
                ? Math.round(
                    timed.reduce((n, e) => n + e.ms!, 0) / timed.length,
                  ) + " ms"
                : na,
              rows[0]?.result ?? na,
            ];
          })}
        />
      </>
    );
  if (tab === "Audit Logs")
    return (
      <Table
        head={["UTC", "Action", "Target", "Result", "Actor"]}
        rows={events
          .filter((e) => !e.provider && e.target !== "learning")
          .map((e) => [
            new Date(e.time).toISOString(),
            e.action,
            e.target,
            e.result,
            e.actor,
          ])}
      />
    );
  if (tab !== "Token Usage") return null;
  function bucket(e: Event) {
    const date = new Date(e.time);
    switch (group) {
      case "Day":
        return date.toISOString().slice(0, 10);
      case "Week":
        date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
        return date.toISOString().slice(0, 10);
      case "Month":
        return date.toISOString().slice(0, 7);
      case "Model":
        return e.model || na;
      case "Feature":
        return e.action;
      case "Student":
        return ids.get(e.actor) || "Staff or former account";
      default:
        return e.provider || na;
    }
  }
  const buckets = new Map<string, Event[]>();
  for (const e of calls) {
    const k = bucket(e);
    if (!buckets.has(k)) buckets.set(k, []);
    buckets.get(k)!.push(e);
  }
  const groups = [...buckets];
  return (
    <>
      <Cards
        items={{
          "Input tokens": reported(calls, "input"),
          "Output tokens": reported(calls, "output"),
          "Total tokens": tokens(calls),
          Requests: calls.length,
          "Failed requests": errors.length,
          "Cache hit rate": pct(gen.length - calls.length, gen.length),
          "Fallback calls": calls.filter((e) => e.fallback).length,
          "Blocked attempts": events.filter((e) => e.blocked).length,
        }}
      />
      {totals}
      <section className="panel stack">
        <h2>Today’s reservations · UTC</h2>
        {(["calls", "tokens"] as const).map((k) => {
          const n = data.budget[k],
            max = k === "calls" ? data.config.requests : data.config.tokens;
          return (
            <div key={k}>
              {n} / {max} {k} <progress value={n} max={max} />
              {(100 * n) / max >= data.config.warning && (
                <strong> Budget warning</strong>
              )}
            </div>
          );
        })}
        <small>
          Reserved tokens are estimates. Failed attempts can consume
          reservations.
        </small>
      </section>
      <label>
        Breakdown within selected dates
        <select value={group} onChange={(e) => set(e.target.value)}>
          {[
            "Provider",
            "Model",
            "Feature",
            "Student",
            "Day",
            "Week",
            "Month",
          ].map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <Bars
        name="Reported tokens"
        pairs={groups.flatMap(([k, v]): Pair[] =>
          tokens(v) === null ? [] : [[k, tokens(v)!]],
        )}
      />
      <Table
        head={[group, "Requests", "Failed", "Input", "Output", "Total"]}
        rows={groups.map(([k, v]) => [
          k,
          v.length,
          v.filter((e) => e.result !== "success").length,
          reported(v, "input") ?? na,
          reported(v, "output") ?? na,
          tokens(v) ?? na,
        ])}
      />
    </>
  );
}
