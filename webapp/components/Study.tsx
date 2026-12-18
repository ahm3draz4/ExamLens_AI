import { Professor } from "./Professor";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import type { Material, Exam, Question } from "../lib/core";
import { kinds, notes } from "../lib/notes";
import { Feedback } from "./Reviews";
import { api, issue, dateOf } from "./client";
import type { Data } from "./Workspace";

type Library = { materials: Material[]; exams: Exam[]; categories: string };
const empty: Library = { materials: [], exams: [], categories: "" };
export function Study({ stats, refresh, section }: Data & { section: string }) {
  const [lib, L] = useState(empty),
    [selected, S] = useState(""),
    [subject, U] = useState(""),
    [message, M] = useState(""),
    [busy, B] = useState(false);
  useEffect(() => {
    api<Library>("study")
      .then(L)
      .catch((e) => M(issue(e)));
  }, []);
  const sub = subject || stats.subjects[0]?.id;
  const list = lib.materials.filter((m) => m.subjectId === sub);
  const m = list.find((x) => x.id === selected) ?? list[0];
  async function run(task: () => Promise<string>) {
    B(true);
    M("");
    try {
      const text = await task();
      M(text);
    } catch (e) {
      M(issue(e));
    } finally {
      try {
        L(await api<Library>("study"));
        await refresh();
      } catch (e) {
        M(issue(e));
      }
      B(false);
    }
  }
  function upload(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const files = Array.from(
      (form.elements.namedItem("files") as HTMLInputElement).files ?? [],
    );
    if (files.length > 5) return M("Select up to five PDFs per batch.");
    void run(async () => {
      const log: string[] = [];
      for (const file of files) {
        M("Reading " + file.name + "…");
        const body = new FormData();
        body.set("file", file);
        body.set("subjectId", sub);
        try {
          const r = await api<{ id: string; incomplete: number }>(
            "study",
            body,
          );
          S(r.id);
          log.push(
            file.name +
              " saved" +
              (r.incomplete
                ? " · check " + r.incomplete + " incomplete pages"
                : ""),
          );
        } catch (e) {
          log.push(file.name + " · " + issue(e));
        }
      }
      form.reset();
      return log.join(" • ");
    });
  }
  const grouped = Array.from(new Set(stats.attempts.map((a) => a.topic)))
    .map((topic) => {
      const rows = stats.attempts.filter((a) => a.topic === topic);
      return {
        topic,
        total: rows.length,
        review: rows.filter((a) => a.review).length,
        miss: rows.filter((a) => !a.review && a.label !== "correct").length,
      };
    })
    .sort((a, b) => b.miss - a.miss);
  return (
    <div className="stack lens">
      <div className="row">
        <Link href="/studylens">StudyLens AI</Link>
        <Link href="/materials">My Materials</Link>
        <Link href="/mock">Mock Exams</Link>
        <Link href="/progress">Progress</Link>
      </div>
      {section === "progress" ? (
        <>
          <section className="panel stack">
            <h2>Revision priorities</h2>
            <p>
              {stats.attempts.length} written and viva attempts ·{" "}
              {lib.exams.length} saved quizzes and exams
            </p>
            {grouped.length === 0 && (
              <p>Complete written or viva practice to find weak topics.</p>
            )}
            {grouped.map((g) => (
              <div key={g.topic} className="line">
                <b>{g.topic}</b> · {g.total} attempts · {g.miss} partial or
                incorrect · {g.review} flagged for review
                <p>
                  {g.miss
                    ? "Revisit the source and try again."
                    : g.review
                      ? "Check flagged answers before relying on this score."
                      : "Try a harder question."}
                </p>
                <Link href={"/written?topic=" + encodeURIComponent(g.topic)}>
                  Practice this topic →
                </Link>
              </div>
            ))}
          </section>
          <section className="panel stack">
            <h2>Quiz and exam history</h2>
            {lib.exams.map((e) => (
              <div className="line" key={e.date}>
                {dateOf(e.date)} · {e.title}{" "}
                <strong>
                  {e.score}/{e.total}
                </strong>
              </div>
            ))}
          </section>
        </>
      ) : (
        <>
          <section className="panel stack">
            <h2>
              {section === "mock"
                ? "Build a practice exam"
                : "Your study library"}
            </h2>
            <div className="lensGrid">
              <label>
                Subject
                <select
                  value={sub ?? ""}
                  onChange={(e) => {
                    U(e.target.value);
                    S("");
                  }}
                >
                  {stats.subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Study material
                <select value={m?.id ?? ""} onChange={(e) => S(e.target.value)}>
                  {list.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <details open={!sub}>
              <summary>Add a subject</summary>
              <form
                className="row"
                onSubmit={(e) => {
                  e.preventDefault();
                  const form = e.currentTarget;
                  void run(async () => {
                    const r = await api<{ subject: { id: string } }>(
                      "subjects",
                      { name: new FormData(form).get("name") },
                    );
                    U(r.subject.id);
                    form.reset();
                    return "Subject added.";
                  });
                }}
              >
                <input
                  aria-label="New subject"
                  name="name"
                  list="categories"
                  required
                  maxLength={120}
                />
                <datalist id="categories">
                  {lib.categories.split("\n").map((s, i) => (
                    <option key={i} value={s} />
                  ))}
                </datalist>
                <button className="btn" disabled={busy}>
                  Create subject
                </button>
              </form>
            </details>
            {sub && (
              <form className="stack" onSubmit={upload}>
                <label>
                  Lecture notes, slides, textbooks or handouts
                  <input
                    required
                    type="file"
                    name="files"
                    multiple
                    accept="application/pdf"
                  />
                </label>
                <small>
                  Choose up to 5 searchable PDFs · 4 MB and 50 pages each · 15
                  saved materials. For scans, run OCR before uploading.
                </small>
                <button className="btn" disabled={busy}>
                  Upload materials
                </button>
              </form>
            )}
          </section>
        </>
      )}
      <div role="status" aria-live="polite">
        {message || (busy ? "Saving…" : "")}
      </div>
      {m && section !== "progress" && (
        <>
          {section === "studylens" && !m.blocked && (
            <Professor key={m.id} m={m} stats={stats} />
          )}
          <Reader key={m.id} {...{ m, stats, run, busy, section }} />
        </>
      )}
      <details className="panel">
        <summary>Report an issue</summary>
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            void run(async () => {
              await api("study/report", {
                text: new FormData(form).get("text"),
              });
              form.reset();
              return "Issue sent to the administrator.";
            });
          }}
        >
          <label>
            Describe the issue without private details
            <textarea name="text" required maxLength={600} />
          </label>
          <button disabled={busy} className="btn">
            Send report
          </button>
        </form>
      </details>
    </div>
  );
}

function Reader({
  m,
  stats,
  run,
  busy,
  section,
}: {
  m: Material;
  stats: Data["stats"];
  run: (task: () => Promise<string>) => Promise<void>;
  busy: boolean;
  section: string;
}) {
  const [chapter, C] = useState(""),
    [page, P] = useState(0),
    [types, T] = useState([...kinds]),
    [count, N] = useState(Math.min(8, stats.maxQuestions)),
    [mode, V] = useState(section === "mock" ? "Mock exam" : "Questions");
  const recent = stats.attempts
    .filter(
      (x) =>
        !x.review &&
        stats.questions.some(
          (q) => q.id === x.questionId && q.paperId === m.id,
        ),
    )
    .slice(0, 5);
  const correct = recent.filter((x) => x.label === "correct").length;
  const suggested =
    recent.length < 3
      ? stats.defaultLevel
      : correct === recent.length
        ? "Hard"
        : correct * 2 < recent.length
          ? "Easy"
          : "Medium";
  const facts = notes(m.pages);
  const chapters = Array.from(new Set(facts.map((f) => f.chapter)));
  const current = chapter && chapters.includes(chapter) ? chapter : "";
  const path = "study/" + m.id;
  const bank = stats.questions.filter((q) => q.study && q.paperId === m.id);
  const past = stats.questions.filter(
    (q) => !q.study && q.subjectId === m.subjectId,
  );
  const hits = (term: string) =>
    past.filter((q) => q.text.toLowerCase().includes(term.toLowerCase()));
  const selected = facts
    .filter((f) => !current || current === f.chapter)
    .slice(0, 400)
    .map((f) => ({ ...f, hits: hits(f.concept).length }))
    .sort(
      (a, b) =>
        b.hits - a.hits ||
        Number(b.definition || b.formula) - Number(a.definition || a.formula),
    );
  const weight = (q: Question) => {
    const matched = past.filter(
      (p) =>
        p.text.toLowerCase().includes(q.study!.concept.toLowerCase()) ||
        (q.topic !== "Unknown" && p.topic === q.topic),
    );
    const attempts = stats.attempts.filter(
      (a) => a.topic === q.topic && !a.review,
    );
    return {
      papers: new Set(matched.map((p) => p.paperId)).size,
      items: matched.length,
      weak: attempts.filter((a) => a.label !== "correct").length,
    };
  };
  const ranked = bank
    .filter(
      (q) =>
        (!current || q.study!.chapter === current) &&
        types.includes(q.study!.kind),
    )
    .map((q) => ({ q, ...weight(q) }))
    .sort(
      (a, b) => b.papers - a.papers || b.items - a.items || b.weak - a.weak,
    );
  const revise = (op: string, data: object = {}) =>
    run(async () => {
      await api(path, { op, ...data });
      return "Changes saved.";
    });
  return (
    <>
      <section className="panel stack">
        <div className="row between">
          <h2>{m.name}</h2>
          <small>
            {m.pages.length} pages · {bank.length} questions
          </small>
        </div>
        <small>Original file · {m.original}</small>
        <details open={section === "materials"}>
          <summary>Manage material</summary>
          <form
            className="row"
            onSubmit={(e) => {
              e.preventDefault();
              void revise("rename", {
                name: new FormData(e.currentTarget).get("name"),
              });
            }}
          >
            <input
              name="name"
              aria-label="Material name"
              required
              defaultValue={m.name}
              maxLength={120}
            />
            <button className="plain" disabled={busy || m.blocked}>
              Rename
            </button>
          </form>
          <button
            className="plain danger"
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Delete this file, generated questions and associated progress?",
                )
              )
                void run(async () => {
                  await api(path, undefined, "DELETE");
                  return "Material deleted.";
                });
            }}
          >
            Delete material
          </button>
        </details>
        {m.blocked ? (
          <p>This bank was paused by an administrator.</p>
        ) : (
          <>
            <details open={!bank.length}>
              <summary>Review extracted text</summary>
              <label>
                Source page
                <select value={page} onChange={(e) => P(+e.target.value)}>
                  {m.pages.map((_, i) => (
                    <option key={i} value={i}>
                      Page {i + 1}
                    </option>
                  ))}
                </select>
              </label>
              <form
                key={page + m.pages[page]}
                className="stack"
                onSubmit={(e) => {
                  e.preventDefault();
                  void revise("correct", {
                    page: page + 1,
                    text: new FormData(e.currentTarget).get("text"),
                  });
                }}
              >
                <textarea
                  rows={7}
                  aria-label="Extracted text"
                  name="text"
                  required
                  defaultValue={m.pages[page]}
                  readOnly={!!bank.length}
                />
                {bank.length ? (
                  <p>Clear this bank before changing the source.</p>
                ) : (
                  <button className="plain" disabled={busy}>
                    Save page corrections
                  </button>
                )}
              </form>
            </details>
            <label>
              Chapter
              <select value={current} onChange={(e) => C(e.target.value)}>
                <option value="">All chapters</option>
                {chapters.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <details>
              <summary>Smart revision notes · important concepts</summary>
              <p>
                First 400 source passages, ranked by exact concept mentions in
                your past questions, then definition and formula cues.
                Importance is an estimate.
              </p>
              {selected.slice(0, 80).map((f, i) => (
                <div key={i} className="line">
                  <strong>{f.concept}</strong> · {f.chapter} · p. {f.page} ·{" "}
                  {f.hits} past questions<p>{f.quote}</p>
                </div>
              ))}
            </details>
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault();
                const level = new FormData(e.currentTarget).get("level");
                void run(async () => {
                  const result = await api<{ count: number }>(path, {
                    op: "generate",
                    chapter: current,
                    types,
                    count,
                    level,
                  });
                  V("Questions");
                  return (
                    result.count +
                    " new questions saved. Only supported items are generated."
                  );
                });
              }}
            >
              <div className="lensGrid">
                <label>
                  Difficulty for new questions
                  {recent.length >= 3 && (
                    <small>
                      Suggested {suggested} from {correct}/{recent.length}{" "}
                      recent correct responses on this material
                    </small>
                  )}
                  <select name="level" defaultValue={suggested}>
                    <option>Easy</option>
                    <option>Medium</option>
                    <option>Hard</option>
                  </select>
                </label>
                <label>
                  Number of questions
                  <input
                    type="number"
                    required
                    min={1}
                    max={stats.maxQuestions}
                    value={count || ""}
                    onChange={(e) => N(+e.target.value)}
                  />
                </label>
              </div>
              <div className="row">
                {kinds.map((t) => (
                  <label className="row" key={t}>
                    <input
                      style={{ width: "auto" }}
                      type="checkbox"
                      checked={types.includes(t)}
                      onChange={() =>
                        T(
                          types.includes(t)
                            ? types.filter((x) => x !== t)
                            : [...types, t],
                        )
                      }
                    />
                    {t}
                  </label>
                ))}
              </div>
              <p>
                Extractive templates use your text. Easy adds hints, hard can
                pair concepts. Arithmetic requires a numeric expression. A
                trained classifier suggests broad topics. Check every answer
                against the cited page.
              </p>
              <div className="row">
                <button
                  className="btn"
                  disabled={
                    busy || !types.length || stats.disabled.includes("generate")
                  }
                >
                  Generate questions
                </button>
                {!!bank.length && (
                  <button
                    type="button"
                    className="plain danger"
                    disabled={busy}
                    onClick={() => {
                      if (
                        confirm(
                          "Clear questions and linked attempts and exams for this material?",
                        )
                      )
                        void revise("clear");
                    }}
                  >
                    Clear bank
                  </button>
                )}
              </div>
            </form>
          </>
        )}
      </section>
      {!m.blocked && !!bank.length && (
        <section className="panel stack">
          <div className="row">
            {["Questions", "Flashcards", "Quiz", "Mock exam"]
              .filter(
                (t) =>
                  t === "Questions" ||
                  !stats.disabled.includes(
                    t === "Flashcards" ? "flashcards" : "mock",
                  ),
              )
              .map((t) => (
                <button
                  key={t}
                  className={mode === t ? "btn" : "plain"}
                  aria-pressed={mode === t}
                  onClick={() => V(t)}
                >
                  {t}
                </button>
              ))}
          </div>
          <p>
            {ranked.length} matching items · {past.length} past questions in
            this subject. We prioritize observed concept or classified topic
            matches across distinct papers, then frequency and weak topics. This
            is not an exam prediction.
          </p>
          {["Quiz", "Mock exam"].includes(mode) && ranked.length > 0 ? (
            <Test
              key={mode + ranked.map((x) => x.q.id).join() + count}
              questions={ranked
                .slice(0, Math.max(1, Math.min(stats.maxQuestions, count)))
                .map((x) => x.q)}
              {...{ mode, path, run, busy }}
            />
          ) : (
            ranked.map(({ q, papers, items, weak }) => (
              <article className="line stack" key={q.id}>
                <small>
                  {q.study!.kind} · {q.study!.level} · {q.topic} · {q.source}
                </small>
                <strong>{q.text}</strong>
                <Feedback question={q.id} />
                <Guidance q={q} />
                <small>
                  {items} matching past questions across {papers} papers ·{" "}
                  {weak} unflagged partial or incorrect attempts in topic
                </small>
                <details>
                  <summary>
                    {mode === "Flashcards"
                      ? "Flip card"
                      : "Reference and explanation"}
                  </summary>
                  <p>{q.reference}</p>
                  <p>Source evidence · {q.study!.quote}</p>
                </details>
                <div className="row">
                  <Link href={"/written?question=" + q.id}>
                    Written practice →
                  </Link>
                  <Link href={"/viva?question=" + q.id}>VivaLens →</Link>
                </div>
              </article>
            ))
          )}
        </section>
      )}
    </>
  );
}

function Guidance({ q }: { q: Question }) {
  const s = q.study!;
  const [level, marks, guide] = (
    {
      "Multiple choice": [
        "Remember",
        1,
        "Choose one term that fits the whole definition.",
      ],
      Definition: [
        "Remember",
        1,
        "Supply the term or its defining property as requested.",
      ],
      Derivation: [
        "Analyze",
        5,
        "State the assumptions, justify each transition and give the resulting relation.",
      ],
      Numerical: [
        "Apply",
        1,
        "Calculate the displayed operation. Enter only the number.",
      ],
      "Long answer": [
        "Analyze",
        4,
        "Explain each requested point and support it with the chapter evidence.",
      ],
      Conceptual: [
        "Understand",
        3,
        "Explain the concept in context and include its defining conditions.",
      ],
      Viva: [
        "Understand",
        2,
        "State the central idea aloud and explain one supporting point.",
      ],
    } as Record<string, [string, number, string]>
  )[s.kind] ?? [
    "Understand",
    2,
    "Give the main statement and a supporting detail or relation.",
  ];
  return (
    <small>
      Bloom · {level} · {marks} suggested {marks === 1 ? "mark" : "marks"} ·{" "}
      {guide} Practice scores count items equally.
    </small>
  );
}

function Test({
  questions,
  mode,
  path,
  run,
  busy,
}: {
  questions: Question[];
  mode: string;
  path: string;
  run: (task: () => Promise<string>) => Promise<void>;
  busy: boolean;
}) {
  const [answers, A] = useState<Record<string, string>>({}),
    [self, S] = useState<Record<string, boolean>>({}),
    [review, R] = useState(false),
    [score, G] = useState<number>();
  const [remaining, clock] = useState<number | null>(null);
  useEffect(() => {
    if (remaining === null || review) return;
    const timeout = setTimeout(() => {
      if (remaining <= 1) R(true);
      clock(remaining - 1);
    }, 1000);
    return () => clearTimeout(timeout);
  }, [remaining, review]);
  return (
    <div className="stack">
      {!review &&
        (remaining === null ? (
          <button
            className="plain"
            onClick={() => clock(questions.length * 120)}
          >
            Start timer · 2 minutes per item (optional)
          </button>
        ) : (
          <b>{remaining} seconds remaining</b>
        ))}
      <h2>
        {mode} · {questions.length} items
      </h2>
      <p>
        Choices and arithmetic use exact answers. Assess other responses against
        the source before saving.
      </p>
      {questions.map((q, i) => (
        <fieldset key={q.id} className="stack" disabled={score !== undefined}>
          <legend>
            {i + 1}. {q.text}
          </legend>
          <Guidance q={q} />
          {q.study!.choices.length ? (
            q.study!.choices.map((c) => (
              <label key={c}>
                <input
                  style={{ width: "auto" }}
                  type="radio"
                  name={q.id}
                  disabled={review}
                  checked={answers[q.id] === c}
                  onChange={() => A({ ...answers, [q.id]: c })}
                />{" "}
                {c}
              </label>
            ))
          ) : (
            <textarea
              aria-label={"Answer " + (i + 1)}
              readOnly={review}
              onChange={(e) => A({ ...answers, [q.id]: e.target.value })}
            />
          )}
          {review && (
            <>
              <strong>Reference · {q.reference}</strong>
              <small>
                Rubric ·{" "}
                {q.study!.kind === "Numerical"
                  ? "Correct operation and result, with units if given."
                  : q.study!.kind === "Multiple choice"
                    ? "Select the matching term."
                    : "Identify " +
                      q.study!.concept +
                      " and cover each key point in the source."}
              </small>
              <small>
                {q.source} · {q.study!.quote}
              </small>
              {q.study!.choices.length || q.study!.kind === "Numerical" ? (
                <p>
                  {answers[q.id]?.trim() === q.reference
                    ? "Correct"
                    : "Review this item"}
                </p>
              ) : (
                <label>
                  <input
                    type="checkbox"
                    style={{ width: "auto" }}
                    checked={!!self[q.id]}
                    disabled={!answers[q.id]?.trim()}
                    onChange={() => S({ ...self, [q.id]: !self[q.id] })}
                  />{" "}
                  My answer covers the reference
                </label>
              )}
            </>
          )}
        </fieldset>
      ))}
      {score !== undefined ? (
        <strong role="status">
          Saved score · {score}/{questions.length}
        </strong>
      ) : !review ? (
        <button className="btn" onClick={() => R(true)}>
          Review answers
        </button>
      ) : (
        <button
          className="btn"
          disabled={busy}
          onClick={() =>
            run(async () => {
              const result = await api<{ score: number }>(path, {
                op: "exam",
                items: questions.map((q) => ({
                  id: q.id,
                  response: answers[q.id]?.trim() || "",
                  self: !!self[q.id],
                })),
              });
              G(result.score);
              return "Saved in Progress.";
            })
          }
        >
          Save result
        </button>
      )}
    </div>
  );
}
