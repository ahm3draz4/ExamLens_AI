import { useState } from "react";
import Link from "next/link";
import { api, issue, type Stats } from "./client";
import type { Material } from "../lib/core";
type Answer = {
  text: string;
  provider: string;
  model?: string;
  reason?: string;
  evidence?: string;
  passages: { name: string; page: number; chapter: string; quote: string }[];
  questions?: { question: string; answer: string }[];
};
export function Professor({ m, stats }: { m: Material; stats: Stats }) {
  const [tab, T] = useState("Teach Me"),
    [answer, A] = useState<Answer>(),
    [busy, B] = useState(false),
    [error, E] = useState("");
  const misses = stats.attempts.filter(
    (a) =>
      (a.label !== "correct" || a.review) &&
      stats.questions.some(
        (q) => q.id === a.questionId && q.subjectId === m.subjectId,
      ),
  );
  return (
    <section className="panel stack">
      <h2>StudyLens AI Professor</h2>
      <div className="row">
        {["Teach Me", "Prepare Me", "Test Me", "Improve Me"].map((t) => (
          <button
            key={t}
            disabled={busy}
            className={tab === t ? "btn" : "plain"}
            onClick={() => {
              T(t);
              E("");
              A(undefined);
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {tab === "Test Me" ? (
        <>
          <p>
            Choose a saved bank and take a timed or untimed exam. The marking
            guide opens after submission.
          </p>
          <Link href="/mock">Open Mock Exams →</Link>
        </>
      ) : (
        <>
          {tab === "Improve Me" && (
            <>
              <p>
                {misses.length} partial, incorrect or flagged attempts in this
                subject. Confirm uncertain grades before revising.
              </p>
              {misses.slice(0, 5).map((a) => (
                <details key={a.id}>
                  <summary>
                    {a.topic} · {a.question}
                  </summary>
                  <p>Your response · {a.answer}</p>
                  <p>{a.feedback}</p>
                  <p>Compare with · {a.reference}</p>
                  <Link href={"/written?question=" + a.questionId}>
                    Retry with the missing points →
                  </Link>
                </details>
              ))}
            </>
          )}
          {tab === "Prepare Me" && (
            <p>
              Choose a concept below. Use the chapter controls to save questions
              and build flashcards.
            </p>
          )}
          <form
            key={tab}
            className="stack"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              B(true);
              E("");
              A(undefined);
              try {
                A(
                  await api<Answer>("teach", {
                    material: m.id,
                    level: form.get("level"),
                    query: form.get("query"),
                    action: form.get("action"),
                    consent: form.has("consent"),
                  }),
                );
              } catch (e) {
                E(issue(e));
              } finally {
                B(false);
              }
            }}
          >
            <label>
              Concept or question
              <input
                name="query"
                required
                minLength={2}
                maxLength={500}
                placeholder="What is deadlock?"
                defaultValue={
                  tab === "Improve Me" ? misses[0]?.question.slice(0, 500) : ""
                }
              />
            </label>
            <div className="lensGrid">
              <label>
                Learning level
                <select name="level">
                  <option>Beginner</option>
                  <option>Intermediate</option>
                  <option>Advanced</option>
                </select>
              </label>
              <label>
                Task
                <select name="action" defaultValue={tab.split(" ")[0]}>
                  <option>Teach</option>
                  <option>Ask</option>
                  <option>Prepare</option>
                  <option>Improve</option>
                </select>
              </label>
            </div>
            {stats.external && (
              <label>
                <input type="checkbox" name="consent" /> For this request I
                agree to send my question and up to five matching excerpts to
                Gemini or Groq, including fallback. Free services may retain or
                use data for training. Do not include confidential material.
              </label>
            )}
            <button
              className="btn"
              disabled={busy || stats.disabled.includes("teacher")}
            >
              {busy ? "Reading…" : "Find evidence"}
            </button>
          </form>
          {error && <div role="alert">{error}</div>}
          {answer && (
            <article className="stack">
              <small>
                {answer.provider} {answer.model} ·{" "}
                {answer.reason || "Check the cited material."}
              </small>
              {answer.model && (
                <>
                  <b>Generated explanation · verify against the source</b>
                  <p>{answer.text}</p>
                </>
              )}
              {!answer.model && answer.text && <p>{answer.text}</p>}
              {answer.passages.map((v, i) => (
                <div className="line" key={i}>
                  <b>
                    {v.name} · {v.chapter} · p. {v.page}
                  </b>
                  <p>{v.quote}</p>
                </div>
              ))}
              {answer.questions?.map((v, i) => (
                <details key={i}>
                  <summary>{v.question}</summary>
                  {v.answer}
                </details>
              ))}
            </article>
          )}
        </>
      )}
    </section>
  );
}
