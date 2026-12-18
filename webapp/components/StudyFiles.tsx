import { useState, useEffect } from "react";
import Link from "next/link";
import { api, issue, type Stats } from "./client";
import type { Data } from "./Workspace";
import type { Material } from "../lib/core";
import { notes } from "../lib/notes";
export function Inbox({ stats, refresh }: Data) {
  const [error, E] = useState("");
  async function update(body: object) {
    try {
      await api("organize", body);
      await refresh();
    } catch (e) {
      E(issue(e));
    }
  }
  return (
    <details className="panel">
      <summary>
        Notifications · {stats.notices.filter((n) => !n.read).length} unread
      </summary>
      <div className="stack">
        <p role="status">{error}</p>
        <div className="row">
          <button
            className="plain"
            onClick={() => update({ op: "read", id: "" })}
          >
            Mark all read
          </button>
          <label>
            <input
              type="checkbox"
              checked={!stats.muted}
              onChange={() => update({ op: "mute", value: !stats.muted })}
            />{" "}
            Study notifications
          </label>
        </div>
        {stats.announcement && <p>Announcement · {stats.announcement}</p>}
        {!stats.notices.length && <p>No recent updates.</p>}
        {stats.notices.map((n) => (
          <div className="line" key={n.id}>
            <Link href={"/" + n.path}>{n.text}</Link> ·{" "}
            {new Date(n.time).toLocaleString()}{" "}
            {!n.read && (
              <button
                className="plain"
                onClick={() => update({ op: "read", id: n.id })}
              >
                Mark read
              </button>
            )}
          </div>
        ))}
      </div>
    </details>
  );
}
const formats = [
  "Questions only",
  "Questions with answers",
  "Answer key",
  "Mock examination",
  "Detailed study guide",
  "Revision notes",
  "Definitions",
  "Formula sheet",
  "Topic analysis",
  "Written results",
  "Viva results",
];
export function StudyFiles({ stats, refresh }: Data) {
  const [id, I] = useState(stats.subjects[0]?.id || ""),
    [docs, D] = useState<Material[]>([]),
    [status, M] = useState(""),
    [format, F] = useState(formats[0]),
    [search, S] = useState(""),
    [saved, B] = useState(false),
    [minutes, T] = useState(60),
    [marks, K] = useState(2),
    [topics, P] = useState<Stats["topics"]>([]);
  const subject = stats.subjects.find((s) => s.id === id);
  const matches = (s: string) => s.toLowerCase().includes(search.toLowerCase());
  useEffect(() => {
    if (!stats.disabled.includes("studylens"))
      api<{ materials: Material[] }>("study")
        .then((x) => D(x.materials.filter((m) => !m.blocked)))
        .catch((e) => M(issue(e)));
  }, [stats]);
  useEffect(() => {
    let live = true;
    if (id && format === "Topic analysis")
      api<Stats>("stats?subjectId=" + encodeURIComponent(id))
        .then((x) => {
          if (live) P(x.topics);
        })
        .catch((e) => M(issue(e)));
    return () => {
      live = false;
    };
  }, [id, format]);
  const questions = stats.questions.filter(
    (q) =>
      q.subjectId === id &&
      (!saved || q.bookmarked) &&
      matches([q.text, q.topic, q.study?.chapter, q.source].join(" ")),
  );
  const files = docs.filter((d) => d.subjectId === id);
  const facts = files
    .flatMap((d) => notes(d.pages).map((n) => ({ ...n, name: d.name })))
    .filter((n) => matches(n.chapter + " " + n.quote));
  const attempts = stats.attempts.filter((a) =>
    questions.some((q) => q.id === a.questionId),
  );
  async function update(body: object) {
    try {
      M("Saving…");
      await api("organize", body);
      await refresh();
      M("Saved.");
    } catch (e) {
      M(issue(e));
    }
  }
  if (!subject) return <Link href="/subjects">Create a subject first →</Link>;
  const kind = formats.indexOf(format);
  return (
    <>
      <section className="panel stack">
        <h2>Study files</h2>
        <div className="row">
          <Link href="/subjects">Manage subjects</Link>
          <Link href="/materials">Upload and organize PDFs</Link>
          <Link href="/progress">Exam results</Link>
        </div>
        <div className="lensGrid">
          <label>
            Subject
            <select
              value={id}
              onChange={(e) => {
                I(e.target.value);
                P([]);
              }}
            >
              {stats.subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.semester}
                </option>
              ))}
            </select>
          </label>
          <label>
            Search chapter, topic or material
            <input type="search" onChange={(e) => S(e.target.value)} />
          </label>
        </div>
        <form
          key={id}
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void update({
              op: "subject",
              id,
              ...Object.fromEntries(new FormData(e.currentTarget)),
            });
          }}
        >
          <label>
            Semester
            <input
              name="semester"
              defaultValue={subject.semester}
              maxLength={60}
            />
          </label>
          <label>
            Revision notes
            <textarea
              name="notes"
              defaultValue={subject.notes}
              maxLength={10000}
            />
          </label>
          <button className="btn">Save semester and notes</button>
        </form>
        <p role="status">{status}</p>
        {files
          .filter((d) => matches([d.name, d.tag, ...d.pages].join(" ")))
          .map((d) => (
            <form
              className="row"
              key={d.id}
              onSubmit={(e) => {
                e.preventDefault();
                void update({
                  op: "tag",
                  id: d.id,
                  tag: new FormData(e.currentTarget).get("tag"),
                });
              }}
            >
              <label>
                {d.name}
                <input
                  name="tag"
                  defaultValue={d.tag}
                  maxLength={120}
                  placeholder="Chapter / topic"
                />
              </label>
              <button className="plain">Save category</button>
            </form>
          ))}
        {attempts[0] && (
          <Link
            href={
              "/" + attempts[0].mode + "?question=" + attempts[0].questionId
            }
          >
            Resume last practice →
          </Link>
        )}
        <label>
          <input type="checkbox" checked={saved} onChange={() => B(!saved)} />{" "}
          Bookmarks only
        </label>
        <details>
          <summary>{questions.length} matching questions</summary>
          {questions.map((q) => (
            <div className="line" key={q.id}>
              {q.text}{" "}
              <button
                className="plain"
                onClick={() =>
                  update({ op: "bookmark", id: q.id, value: !q.bookmarked })
                }
              >
                {q.bookmarked ? "Remove bookmark" : "Bookmark"}
              </button>
            </div>
          ))}
        </details>
        <label>
          Export layout
          <select value={format} onChange={(e) => F(e.target.value)}>
            {formats.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {kind === 3 && (
          <div className="row">
            <label>
              Duration (min)
              <input
                type="number"
                min={1}
                max={480}
                value={minutes}
                onChange={(e) => T(+e.target.value)}
              />
            </label>
            <label>
              Marks per question
              <input
                type="number"
                min={1}
                max={100}
                value={marks}
                onChange={(e) => K(+e.target.value)}
              />
            </label>
          </div>
        )}
        <button
          className="btn"
          disabled={
            kind === 3 &&
            (!Number.isInteger(minutes) ||
              !Number.isInteger(marks) ||
              minutes < 1 ||
              minutes > 480 ||
              marks < 1 ||
              marks > 100)
          }
          onClick={() => window.print()}
        >
          Print / Save as PDF
        </button>
        <small>
          Select Save as PDF in your browser. Preview reflects the selected
          filters. Source notes cover the subject.
        </small>
      </section>
      <article className="panel stack printGuide">
        <strong>ExamLens AI · {subject.semester}</strong>
        <h2>
          {subject.name} · {format}
        </h2>
        {kind === 3 && (
          <p>
            {minutes} minutes · {marks * questions.length} marks · Name
            ____________________
          </p>
        )}
        {kind <= 4 &&
          questions.map((q, i) => (
            <section className="line" key={q.id}>
              <small>
                {q.study?.chapter || q.topic} ·{" "}
                {q.source ||
                  stats.papers.find((p) => p.id === q.paperId)?.title}
              </small>
              <h3>
                {i + 1}. {kind === 2 ? "Answer" : q.text}{" "}
                {kind === 3 && " [" + marks + "]"}
              </h3>
              {kind !== 2 && q.study?.choices.map((c) => <p key={c}>○ {c}</p>)}
              {[1, 2, 4].includes(kind) && (
                <p>{q.reference || "Reference pending review"}</p>
              )}
              {kind === 4 && q.study && (
                <p>Source evidence · {q.study.quote}</p>
              )}
            </section>
          ))}
        {[4, 5].includes(kind) && (
          <p style={{ whiteSpace: "pre-wrap" }}>
            {subject.notes || "No revision notes saved."}
          </p>
        )}
        {[4, 6, 7].includes(kind) &&
          facts
            .filter(
              (n) => kind === 4 || (kind === 6 ? n.definition : n.formula),
            )
            .map((n, i) => (
              <section key={i}>
                <h3>
                  {n.chapter} · {n.concept}
                </h3>
                <p>{n.quote}</p>
                <small>
                  {n.name} · p. {n.page}
                </small>
              </section>
            ))}
        {kind === 8 && (
          <>
            <p>Revision priorities based on available evidence.</p>
            {topics.map((t) => (
              <section key={t.topic}>
                <h3>
                  {t.topic} · {Math.round(t.priority * 100)}/100
                </h3>
                <p>
                  {t.papers} papers · {t.count} questions. {t.strategy}
                </p>
              </section>
            ))}
          </>
        )}
        {kind >= 9 &&
          attempts
            .filter((a) => a.mode === (kind === 9 ? "written" : "viva"))
            .map((a) => (
              <section key={a.id}>
                <h3>{a.question}</h3>
                <p>{a.answer}</p>
                <p>
                  {a.review ? "Review required" : a.label} · {a.feedback}
                </p>
                <p>Reference · {a.reference}</p>
              </section>
            ))}
        <small>
          Practice material · Check answers against your course sources.
        </small>
      </article>
    </>
  );
}
