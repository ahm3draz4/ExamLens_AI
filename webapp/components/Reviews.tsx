"use client";
import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { api, issue } from "./client";
import { categories, problems, states } from "../lib/categories";
import type { Review } from "../lib/reviews";
export function Feedback({
  question,
  attempt,
}: {
  question?: string;
  attempt?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    page = usePathname();
  const [opened, show] = useState(false);
  const [msg, M] = useState(""),
    [busy, B] = useState(false),
    [done, D] = useState(false);
  if (page === "/owner" || page.startsWith("/owner/")) return null;
  return (
    <>
      <button
        type="button"
        className={question ? "plain" : "floatReview"}
        onClick={() => {
          M("");
          D(false);
          show(true);
          ref.current?.showModal();
        }}
      >
        {question ? "Report issue" : "Feedback"}
      </button>
      <dialog
        onClose={() => show(false)}
        ref={ref}
        aria-label="Feedback and reports"
      >
        {opened && (
          <form
            method="post"
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const f = e.currentTarget,
                form = new FormData(f);
              B(true);
              try {
                await api(question ? "dispute" : "reviews", {
                  ...Object.fromEntries(form),
                  page,
                  question,
                  attempt,
                  ...(question
                    ? {}
                    : {
                        rating: Number(form.get("rating")),
                        contact: form.has("contact"),
                        consent: form.has("consent"),
                      }),
                });
                f.reset();
                D(true);
                M("Thank you. Your feedback has been saved for review.");
              } catch (err) {
                M(issue(err));
              } finally {
                B(false);
              }
            }}
          >
            <div className="row between">
              <h2>
                {question ? "Report an academic issue" : "Share feedback"}
              </h2>
              <button
                type="button"
                className="plain"
                onClick={() => ref.current?.close()}
              >
                Close
              </button>
            </div>
            {!done && (
              <>
                <input name="trap" hidden autoComplete="off" />
                {!question && (
                  <fieldset>
                    <legend>Overall experience</legend>
                    <div className="row">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <label key={n}>
                          <input
                            type="radio"
                            required
                            name="rating"
                            value={n}
                          />
                          {n} ★
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <label>
                  Category
                  <select name="category">
                    {(question ? problems : categories).map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
                <label>
                  {question ? "Explanation (optional)" : "Your feedback"}
                  <textarea
                    required={!question}
                    name="text"
                    minLength={question ? 0 : 5}
                    maxLength={1500}
                  />
                </label>
                {question ? (
                  <small>
                    The owner can inspect this question, its reference and the
                    reported attempt. Never include credentials.
                  </small>
                ) : (
                  <>
                    <label>
                      Suggestion (optional)
                      <input name="suggestion" maxLength={500} />
                    </label>
                    <label>
                      Email (optional)
                      <input type="email" name="email" />
                    </label>
                    <label>
                      <input type="checkbox" name="contact" /> You may contact
                      me
                    </label>
                    <label>
                      <input type="checkbox" name="consent" /> Publish my
                      feedback text anonymously if approved
                    </label>
                    <small>
                      Signed-in submissions link to your account. Omit private
                      information.
                    </small>
                  </>
                )}
                <button className="btn" disabled={busy}>
                  {busy ? "Sending…" : "Submit feedback"}
                </button>
              </>
            )}
            <p role="status">{msg}</p>
          </form>
        )}
      </dialog>
    </>
  );
}
export function ReviewDesk({
  academic = false,
  summary,
  start,
  end,
}: {
  academic?: boolean;
  summary: boolean;
  start: string;
  end: string;
}) {
  const [rows, R] = useState<Review[]>([]),
    [msg, M] = useState(""),
    [search, S] = useState(""),
    [state, T] = useState(""),
    [category, C] = useState(""),
    [current, A] = useState<Review>(),
    [detail, F] = useState<{
      question?: string;
      reference?: string;
      response?: string;
      grade?: string;
      editable?: boolean;
    }>({});
  function load() {
    api<Review[]>("owner/reviews")
      .then(R)
      .catch((e) => M(issue(e)));
  }
  useEffect(() => {
    load();
  }, []);
  const list = rows.filter(
    (r) =>
      (summary || academic === "question" in r.data) &&
      !r.data.test &&
      r.time >= Date.parse(start) &&
      r.time < Date.parse(end) + 86400000,
  );
  const active = list.filter((r) => r.state !== "Archived");
  const rated = active.flatMap((r) =>
    "rating" in r.data ? [r.data.rating] : [],
  );
  const filtered = list.filter(
    (r) =>
      (!state || r.state === state) &&
      (!category || r.data.category === category) &&
      JSON.stringify(r).toLowerCase().includes(search.toLowerCase()),
  );
  const tally = (group: (r: Review) => string) =>
    Object.entries(
      active.reduce<Record<string, number>>((o, r) => {
        const k = group(r);
        o[k] = (o[k] || 0) + 1;
        return o;
      }, {}),
    ).map(([k, v]) => (
      <span className="chip" key={k}>
        {k} · {v}
      </span>
    ));
  function csv() {
    const lines = [
      ["UTC", "Page", "Category", "Rating", "Feedback", "Suggestion", "Status"],
      ...filtered.map(({ data: d, state, time }) => [
        new Date(time).toISOString(),
        d.page,
        d.category,
        "rating" in d ? String(d.rating) : "",
        d.text,
        "suggestion" in d ? d.suggestion : "",
        state,
      ]),
    ];
    const link = document.createElement("a");
    link.href = URL.createObjectURL(
      new Blob(
        [
          lines
            .map((l) =>
              l
                .map(
                  (v) =>
                    '"' +
                    v.replace(/^(\s*[=+@-])/, "'$1").replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
        ],
        { type: "text/csv" },
      ),
    );
    link.download = "reviews.csv";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <section className="stack panel">
      <h2>
        {summary
          ? "Satisfaction and open reports"
          : academic
            ? "Academic reports"
            : "Visitor ratings"}
      </h2>
      {academic ? (
        <p>
          {active.filter((r) => r.state !== "Resolved").length} unresolved
          academic issues
        </p>
      ) : (
        <>
          {" "}
          <p>
            Latest 1,000 submissions · excludes test records. {rated.length}{" "}
            ratings · average{" "}
            {rated.length
              ? (rated.reduce((a, b) => a + b, 0) / rated.length).toFixed(2)
              : "Unavailable"}{" "}
            · {rated.filter((x) => x >= 4).length} positive ·{" "}
            {rated.filter((x) => x <= 2).length} negative ·{" "}
            {active.length - rated.length} academic reports ·{" "}
            {
              active.filter(
                (r) =>
                  r.state !== "Resolved" && (!summary || "question" in r.data),
              ).length
            }{" "}
            open
          </p>
          <div className="row">
            {[1, 2, 3, 4, 5].map((n) => (
              <span key={n}>
                {n} ★{" "}
                <meter
                  max={rated.length || 1}
                  value={rated.filter((x) => x === n).length}
                />{" "}
                {rated.filter((x) => x === n).length}
              </span>
            ))}
          </div>
        </>
      )}
      <div className="row">{tally((r) => r.data.category)}</div>
      <p role="status">{msg}</p>
      {!summary && (
        <>
          <div className="row">
            {tally((r) => new Date(r.time).toISOString().slice(0, 10))}
          </div>
          <input
            aria-label="Search reviews"
            placeholder="Search reviews"
            onChange={(e) => S(e.target.value)}
          />
          <div className="row">
            <select aria-label="Status" onChange={(e) => T(e.target.value)}>
              <option value="">All statuses</option>
              {states.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <select aria-label="Category" onChange={(e) => C(e.target.value)}>
              <option value="">All categories</option>
              {(academic ? problems : categories).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
            <button className="plain" onClick={csv}>
              Export CSV
            </button>
          </div>
          {current && (
            <form
              key={current._id}
              className="panel stack"
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                if (!confirm("Save review, corrections and any notification?"))
                  return;
                try {
                  await api("owner/reviews", {
                    ...Object.fromEntries(f),
                    op: "update",
                    id: current._id,
                    version: current.version,
                    approved: f.has("approved"),
                  });
                  M("Saved.");
                  A(undefined);
                  load();
                } catch (err) {
                  M(issue(err));
                }
              }}
            >
              <h3>{current.data.category}</h3>
              <p>{current.data.text}</p>
              {"rating" in current.data && (
                <>
                  <p>
                    {current.data.suggestion} ·{" "}
                    {current.data.contact
                      ? current.data.email
                      : "No contact permission"}
                  </p>
                  {current.data.consent && (
                    <label>
                      <input
                        type="checkbox"
                        name="approved"
                        defaultChecked={current.approved}
                      />{" "}
                      Approve public testimonial
                    </label>
                  )}
                </>
              )}
              {detail.question && (
                <>
                  <p>{detail.question}</p>
                  <p>Reference · {detail.reference}</p>
                  {detail.editable && (
                    <label>
                      Approved replacement answer
                      <textarea name="reference" />
                    </label>
                  )}
                </>
              )}
              {detail.grade && (
                <>
                  <p>
                    {detail.response} · {detail.grade}
                  </p>
                  <label>
                    Reviewer decision
                    <select name="grade">
                      <option value="">Keep assessment</option>
                      <option>correct</option>
                      <option>partial</option>
                      <option>incorrect</option>
                    </select>
                  </label>
                </>
              )}
              <label>
                Status
                <select name="state" defaultValue={current.state}>
                  {states.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </label>
              <label>
                Internal notes
                <textarea name="notes" defaultValue={current.notes} />
              </label>
              {current.actor && (
                <label>
                  Notify student
                  <input name="reply" maxLength={500} />
                </label>
              )}
              <button className="btn">Save review</button>
            </form>
          )}
          {filtered.length === 0 && <p>No matching submissions.</p>}
          {filtered.map((r) => (
            <button
              className="plain"
              key={r._id}
              onClick={async () => {
                try {
                  F(
                    await api("owner/reviews", {
                      op: "read",
                      id: r._id,
                      version: r.version,
                    }),
                  );
                  A(r);
                } catch (err) {
                  M(issue(err));
                }
              }}
            >
              {new Date(r.time).toLocaleDateString()} · {r.data.category} ·{" "}
              {r.state} · {r.data.text.slice(0, 90)}
            </button>
          ))}
        </>
      )}
    </section>
  );
}
