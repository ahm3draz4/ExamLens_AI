import { Coaching } from "./Professor";
import { Feedback } from "./Reviews";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Pencil,
  Mic,
  PenLine,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import {
  api,
  dateOf,
  issue,
  labels,
  type Stats,
  type Question,
  type Attempt,
} from "./client";
import type { Data } from "./Workspace";

function Pager({
  page,
  count,
  set,
}: {
  page: number;
  count: number;
  set: (n: number) => void;
}) {
  const last = Math.ceil(count / 8);
  if (last < 2) return null;
  return (
    <div className="row between">
      <button disabled={!page} className="plain" onClick={() => set(page - 1)}>
        <ArrowLeft /> Previous
      </button>
      <span>
        Page {page + 1} of {last}
      </span>
      <button
        disabled={page >= last - 1}
        className="plain"
        onClick={() => set(page + 1)}
      >
        Next <ArrowRight />
      </button>
    </div>
  );
}
function PracticeLinks({ query }: { query: string }) {
  return (
    <div className="row">
      <Link className="plain" href={"/written?" + query}>
        <PenLine /> Write
      </Link>
      <Link className="plain" href={"/viva?" + query}>
        <Mic /> Viva
      </Link>
    </div>
  );
}

export function QuestionBank({ stats, refresh }: Data) {
  const params = new URLSearchParams(location.search);
  const [search, setSearch] = useState("");
  const [paper, setPaper] = useState(params.get("paper") || "");
  const [topic, setTopic] = useState(params.get("topic") || "");
  const [page, setPage] = useState(0);
  const topics = Array.from(
    new Set(stats.questions.map((q) => q.topic)),
  ).sort();
  const records = stats.questions.filter(
    (q) =>
      (!paper || paper === q.paperId) &&
      (!topic || topic === q.topic) &&
      q.text.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <section className="panel filters">
        <label>
          Search
          <input
            type="search"
            value={search}
            placeholder="Find a question"
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <label>
          Paper
          <select
            value={paper}
            onChange={(e) => {
              setPaper(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All papers</option>
            <option value="bank">Built-in bank</option>
            {stats.papers.map((p) => (
              <option value={p.id} key={p.id}>
                {p.title}
              </option>
            ))}
          </select>
        </label>
        <label>
          Topic
          <select
            value={topic}
            onChange={(e) => {
              setTopic(e.target.value);
              setPage(0);
            }}
          >
            <option value="">All topics</option>
            {topics.map((t) => (
              <option value={t} key={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </section>
      <div className="row between">
        <b>
          {records.length} {records.length === 1 ? "question" : "questions"}
        </b>
        <Link href="/analysis">Topic analysis →</Link>
      </div>
      {!records.length && (
        <div className="panel">
          No questions match these filters.{" "}
          <button
            className="plain"
            onClick={() => {
              setTopic("");
              setSearch("");
              setPaper("");
              setPage(0);
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      {records.slice(page * 8, page * 8 + 8).map((q) => (
        <QuestionCard {...{ q, stats, refresh }} key={q.id} />
      ))}
      <Pager
        page={page}
        count={records.length}
        set={(n) => {
          setPage(n);
          window.scrollTo(0, 0);
        }}
      />
    </>
  );
}

function QuestionCard({ q, stats, refresh }: Data & { q: Question }) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [changed, setChanged] = useState(false);
  const paper = stats.papers.find((p) => p.id === q.paperId);
  const related = stats.questions.filter((item) =>
    q.similarIds.includes(item.id),
  );
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    if (data.topic === q.topic) delete data.topic;
    try {
      await api("questions/" + q.id, data, "PATCH");
      await refresh();
      setEditing(false);
      setChanged(true);
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <article className="panel stack">
      <div className="row between">
        <span className="chip">{q.topic}</span>
        <small>
          {paper?.title || q.source || "Built-in bank"}
          {q.page ? " · p. " + q.page : ""}
          {q.confidence != null
            ? " · " + Math.round(q.confidence * 100) + "% model confidence"
            : ""}
        </small>
      </div>
      {editing ? (
        <form onSubmit={save} className="stack">
          <label>
            Question text
            <textarea
              name="text"
              defaultValue={q.text}
              rows={4}
              required
              maxLength={4000}
            />
          </label>
          <label>
            Topic
            <input
              name="topic"
              defaultValue={q.topic}
              required
              maxLength={120}
            />
          </label>
          <p>
            Editing the question reruns classification. Edit its topic to
            override the prediction.
          </p>
          <label>
            Reference answer
            <textarea
              name="reference"
              defaultValue={q.reference}
              rows={4}
              placeholder="Enter a verified answer from your marking guide"
              maxLength={4000}
            />
          </label>
          <p>
            Verify the reference against your course materials before saving.
            The grader uses it to assess your response.
          </p>
          {error && <div role="alert">{error}</div>}
          <div className="row">
            <button className="btn" disabled={busy}>
              {busy ? "Saving…" : "Save changes"}
            </button>
            <button
              type="button"
              className="plain"
              onClick={() => setEditing(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <h3>{q.text}</h3>
          {q.subjectId !== "bank" && <Feedback question={q.id} />}
          {changed && <div role="status">Changes saved.</div>}
          {q.reference ? (
            <details>
              <summary>Reference answer</summary>
              <p>{q.reference}</p>
              <small>{q.source || "Your course reference"}</small>
            </details>
          ) : (
            <p>Add a verified reference answer to practice this question.</p>
          )}
          {!!related.length && (
            <details>
              <summary>Related questions ({related.length})</summary>
              {related.map((item) => (
                <p className="line" key={item.id}>
                  <b>
                    {stats.papers.find((p) => p.id === item.paperId)?.title}
                  </b>{" "}
                  · {item.text}
                </p>
              ))}
            </details>
          )}
          <div className="row between">
            {!q.study && q.subjectId !== "bank" && (
              <button
                className="plain"
                onClick={() => {
                  setEditing(true);
                  setChanged(false);
                }}
              >
                <Pencil />
                {q.reference ? "Edit question" : "Edit & add reference"}
              </button>
            )}
            {q.reference && <PracticeLinks query={"question=" + q.id} />}
          </div>
        </>
      )}
    </article>
  );
}

export function Analysis({ stats }: { stats: Stats }) {
  const [topics, setTopics] = useState(stats.topics);
  const [subject, setSubject] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function choose(id: string) {
    setBusy(true);
    setError("");
    try {
      setTopics(
        id ? (await api<Stats>("stats?subjectId=" + id)).topics : stats.topics,
      );
      setSubject(id);
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  const total = topics.reduce((sum, t) => sum + t.count, 0);
  const repeated = stats.questions.filter(
    (q) =>
      !q.study && q.similarIds.length && (!subject || subject === q.subjectId),
  ).length;
  return (
    <>
      <div className="panel stack">
        <h2>Revision priorities</h2>
        <p>
          Priority combines recurrence, marks, syllabus matches, prerequisites
          and weakness. Missing signals are excluded and weights rescaled.
          Scores are not probabilities. The bars show each topic’s share of past
          questions. Future exams may differ.
        </p>
        <label>
          Subject
          <select
            disabled={busy}
            value={subject}
            onChange={(e) => choose(e.target.value)}
          >
            <option value="">All subjects</option>
            {stats.subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        {error && <div role="alert">{error}</div>}
        {busy ? (
          <p role="status">Loading analysis…</p>
        ) : total ? (
          <b>
            {total} questions · {repeated} with related questions
          </b>
        ) : (
          <Link href="/papers">Add a paper to see topic frequencies →</Link>
        )}
        {topics.map((t) => {
          const query = "topic=" + encodeURIComponent(t.topic);
          const available = stats.questions.some(
            (q) =>
              q.topic === t.topic &&
              q.reference &&
              (!subject || q.subjectId === subject || q.subjectId === "bank"),
          );
          return (
            <div key={t.topic} className="line stack">
              <div className="row between">
                <h3>{t.topic}</h3>
                <span>
                  {t.count} / {total} ({Math.round((100 * t.count) / total)}%)
                </span>
              </div>
              <details>
                <summary>
                  Priority {Math.round(t.priority * 100)}/100 · {t.papers}{" "}
                  distinct papers ·{" "}
                  {t.allocated
                    ? t.allocated + " stated marks"
                    : "Marks unavailable"}
                </summary>
                <p>{t.strategy}</p>
                <p>
                  Observed signals ·{" "}
                  {Object.entries(t.signals)
                    .filter(([, v]) => v !== null)
                    .map(
                      ([k, v]) => k + " " + Math.round(Number(v) * 100) + "%",
                    )
                    .join(" · ")}
                </p>
                <p>
                  Patterns ·{" "}
                  {t.patterns.join(", ") || "No explicit command words"} ·
                  Syllabus matches · {t.aligned.join(", ") || "None recorded"}
                </p>
                {t.links.map((g, i) => (
                  <p key={i}>Related wording · {g.join(" / ")}</p>
                ))}
                {t.sources.map((x, i) => (
                  <p key={i}>
                    <b>
                      {x.title} · {x.chapter} · p. {x.page} · {x.concept}
                    </b>
                    <br />
                    {x.quote}
                  </p>
                ))}
                {t.dependencies.map((x, i) => (
                  <p key={i}>Possible prerequisite · {x}</p>
                ))}
                <p>Suggested practice · {t.suggestion}</p>
                {stats.external && (
                  <Coaching
                    key={subject + t.topic}
                    topic={t.topic}
                    subjectId={subject}
                  />
                )}
                <small>
                  Broad CS classifier. For other subjects, review or edit topics
                  in the question bank.
                </small>
              </details>
              <div className="bar">
                <div style={{ width: (100 * t.count) / total + "%" }} />
              </div>
              <div className="row between">
                <Link href={"/questions?" + query}>Review questions</Link>
                {available && (
                  <PracticeLinks
                    query={query + (subject ? "&subject=" + subject : "")}
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function Assessment({
  a,
  external,
}: {
  a: Attempt;
  external?: boolean;
}) {
  const [helpful, setHelpful] = useState(a.rating?.helpful);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function rate(value: boolean) {
    setBusy(true);
    setError("");
    try {
      await api("feedback", { attemptId: a.id, helpful: value });
      setHelpful(value);
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="stack assessment">
      <div className="row">
        <b className={"chip " + a.label}>
          {a.review ? "Needs review" : labels[a.label] || a.label}
        </b>
        {a.review && <strong>Check this result with a tutor</strong>}
      </div>
      <small>
        {a.modelVersion === "human-reviewed"
          ? "Human review"
          : "Automated practice feedback · verify with your course materials"}
      </small>
      <p>{a.feedback}</p>
      {external && <Coaching key={a.id} topic={a.topic} attemptId={a.id} />}
      <Feedback question={a.questionId} attempt={a.id} />
      <div className="pairs">
        <div>
          <strong>Your answer</strong>
          <p>{a.answer}</p>
        </div>
        <div>
          <strong>Reference answer</strong>
          <p>{a.reference}</p>
        </div>
      </div>
      <small>
        {a.review ? "Tentative feedback · " + labels[a.label] + " · " : ""}
        {a.modelVersion}
        {a.confidence != null
          ? " · " +
            Math.round(a.confidence * 100) +
            "% confidence in this label"
          : ""}{" "}
        · For revision only
      </small>
      <div className="row">
        Was this helpful?
        <button
          className="plain"
          aria-pressed={helpful === true}
          disabled={busy}
          onClick={() => rate(true)}
        >
          <ThumbsUp /> Yes
        </button>
        <button
          className="plain"
          aria-pressed={helpful === false}
          disabled={busy}
          onClick={() => rate(false)}
        >
          <ThumbsDown /> No
        </button>
      </div>
      {helpful !== undefined && <small role="status">Feedback saved.</small>}
      {error && <div role="alert">{error}</div>}
    </div>
  );
}

export function HistoryList({ stats }: { stats: Stats }) {
  const [search, setSearch] = useState("");
  const [mode, setMode] = useState("");
  const [page, setPage] = useState(0);
  const rows = stats.attempts.filter(
    (a) =>
      (!mode || mode === a.mode) &&
      [a.answer, a.topic, a.question]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase()),
  );
  return (
    <>
      <div className="panel pairs">
        <label>
          Search your answers
          <input
            type="search"
            value={search}
            placeholder="Topic, question or answer"
            onChange={(e) => {
              setPage(0);
              setSearch(e.target.value);
            }}
          />
        </label>
        <label>
          Mode
          <select
            value={mode}
            onChange={(e) => {
              setPage(0);
              setMode(e.target.value);
            }}
          >
            <option value="">All practice</option>
            <option value="written">Written practice</option>
            <option value="viva">Viva</option>
          </select>
        </label>
      </div>
      <div className="row between">
        <b>{rows.length} answers</b>
        <Link href="/papers">View past paper analyses →</Link>
      </div>
      {!rows.length && (
        <p>
          {stats.attempts.length
            ? "No answers match your filters."
            : "Your answers will appear here after your first practice."}
        </p>
      )}
      {rows.slice(page * 8, page * 8 + 8).map((a) => (
        <details key={a.id} className="panel">
          <summary>
            <small>
              {labels[a.mode]} · {dateOf(a.createdAt)} · {a.topic}
            </small>
            <h3>{a.question}</h3>
            <span>
              {a.review ? "Needs review" : labels[a.label]} · View feedback
            </span>
          </summary>
          <Assessment a={a} external={stats.external} />
        </details>
      ))}
      <Pager
        page={page}
        count={rows.length}
        set={(n) => {
          setPage(n);
          window.scrollTo(0, 0);
        }}
      />
    </>
  );
}
