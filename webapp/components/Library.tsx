import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  Download,
  FileText,
  FolderPlus,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { api, dateOf, issue, type Subject, type Paper } from "./client";
import type { Data } from "./Workspace";

export function Subjects({ stats: { subjects, papers }, refresh }: Data) {
  const [selected, setSelected] = useState<Subject>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const inputs = new FormData(form);
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      const syllabus = String(inputs.get("syllabus"))
        .split(",")
        .map((v) => v.trim())
        .filter(Boolean);
      await api(
        selected ? "subjects/" + selected.id : "subjects",
        { name: inputs.get("name"), syllabus },
        selected ? "PATCH" : "POST",
      );
      await refresh();
      form.reset();
      setSuccess(selected ? "Subject updated." : "Subject added.");
      setSelected(undefined);
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form onSubmit={save} className="panel stack" key={selected?.id}>
        <h2 className="row">
          <FolderPlus /> {selected ? "Edit subject" : "New subject"}
        </h2>
        <div className="pairs">
          <label>
            Subject name
            <input
              name="name"
              defaultValue={selected?.name}
              placeholder="e.g. Data structures"
              maxLength={120}
              required
            />
          </label>
          <label>
            Syllabus topics (optional)
            <input
              name="syllabus"
              defaultValue={selected?.syllabus?.join(", ")}
              placeholder="Separate topics with commas"
              maxLength={1000}
            />
          </label>
        </div>
        <p>
          Use topic names that match your question tags to guide revision
          priorities.
        </p>
        <div className="row">
          <button className="btn" disabled={busy}>
            {!selected && <Plus />}
            {busy ? "Saving…" : selected ? "Save changes" : "Add subject"}
          </button>
          {selected && (
            <button
              className="plain"
              type="button"
              onClick={() => setSelected(undefined)}
            >
              Cancel
            </button>
          )}
        </div>
        {error && <div role="alert">{error}</div>}
        {success && (
          <div role="status">
            {success} <Link href="/papers">Add a paper</Link>
          </div>
        )}
      </form>
      <section className="panel stack">
        <h2>Your subjects</h2>
        {!subjects.length && (
          <p>
            Your subjects will appear here. Add one above to organize your
            papers.
          </p>
        )}
        {subjects.map((s) => {
          const count = papers.filter((p) => p.subjectId === s.id).length;
          return (
            <article key={s.id} className="line row between">
              <div>
                <h3>{s.name}</h3>
                <small>
                  {count} {count === 1 ? "paper" : "papers"}
                  {s.syllabus?.length ? " · " + s.syllabus.join(", ") : ""}
                </small>
              </div>
              <div className="row">
                <Link className="plain" href={"/papers?subject=" + s.id}>
                  <FileText />
                  Papers
                </Link>
                <button
                  className="plain"
                  disabled={busy}
                  onClick={() => {
                    setSelected(s);
                    setSuccess("");
                    setError("");
                    window.scrollTo(0, 0);
                  }}
                >
                  <Pencil />
                  Edit
                </button>
                <Remove
                  path={"subjects/" + s.id}
                  prompt={
                    "Delete " +
                    s.name +
                    " and its papers, extracted questions and associated records?"
                  }
                  refresh={async () => {
                    if (s.id === selected?.id) setSelected(undefined);
                    setSuccess("");
                    await refresh();
                  }}
                />
              </div>
            </article>
          );
        })}
      </section>
    </>
  );
}

function Remove({
  path,
  prompt,
  refresh,
}: {
  path: string;
  prompt: string;
  refresh: Data["refresh"];
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function remove() {
    if (!window.confirm(prompt)) return;
    setBusy(true);
    setError("");
    try {
      await api(path, undefined, "DELETE");
      await refresh();
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button className="plain danger" disabled={busy} onClick={remove}>
        <Trash2 />
        {busy ? "Removing…" : "Delete"}
      </button>
      {error && <div role="alert">{error}</div>}
    </>
  );
}

export function Papers({
  stats: { subjects, papers, questions },
  refresh,
}: Data) {
  const initial = new URLSearchParams(location.search).get("subject");
  const [subject, setSubject] = useState(
    subjects.find((s) => s.id === initial)?.id ?? subjects[0]?.id ?? "",
  );
  const [pdf, setPdf] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{ paper: Paper; count: number }>();
  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const inputs = new FormData(form);
    setBusy(true);
    setError("");
    setSuccess(undefined);
    try {
      if (pdf && (inputs.get("file") as File)?.size > 4000000)
        throw new Error(
          "Choose a PDF under 4 MB or paste the questions instead.",
        );
      const result = await api<{ paper: Paper; questions: unknown[] }>(
        "papers",
        pdf ? inputs : Object.fromEntries(inputs),
      );
      await refresh();
      form.reset();
      setSuccess({ paper: result.paper, count: result.questions.length });
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  if (!subjects.length)
    return (
      <div className="panel stack">
        <h2>Where should we file your paper?</h2>
        <p>
          Create a subject to keep your papers and extracted questions together.
        </p>
        <Link className="btn" href="/subjects">
          Create a subject <ArrowRight />
        </Link>
      </div>
    );
  const visible = papers.filter((p) => p.subjectId === subject);
  return (
    <>
      <form onSubmit={upload} className="panel stack">
        <h2>Analyze a past paper</h2>
        <div className="pairs">
          <label>
            Subject
            <select
              name="subjectId"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                setSuccess(undefined);
              }}
              disabled={busy}
            >
              {subjects.map((s) => (
                <option value={s.id} key={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Paper title
            <input
              name="title"
              required
              placeholder="e.g. Spring midterm"
              maxLength={120}
            />
          </label>
        </div>
        <div className="toggle">
          {["Upload PDF", "Paste text"].map((label, i) => (
            <button
              type="button"
              key={i}
              disabled={busy}
              aria-pressed={pdf === (i === 0)}
              onClick={() => {
                setPdf(i === 0);
                setError("");
                setSuccess(undefined);
              }}
            >
              {label}
            </button>
          ))}
        </div>
        {pdf ? (
          <label className="upload">
            <Upload /> Choose a PDF up to 4 MB
            <input
              name="file"
              type="file"
              required
              accept="application/pdf,.pdf"
            />
          </label>
        ) : (
          <label>
            Questions
            <textarea
              name="text"
              rows={6}
              maxLength={100000}
              required
              placeholder={
                "Number each question on a new line.\n1. Explain …\n2. Compare …"
              }
            />
          </label>
        )}
        <p>
          Use up to 100 questions. Remove personal details and only upload
          material you have permission to share.{" "}
          <Link href="/privacy">Privacy</Link>
        </p>
        <button className="btn" disabled={busy}>
          {busy ? "Analyzing paper…" : "Analyze paper"}
          <ArrowRight />
        </button>
        {error && <div role="alert">{error}</div>}
        {success && (
          <div role="status" className="stack">
            <b>
              {success.count} {success.count === 1 ? "question" : "questions"}{" "}
              found in {success.paper.title}.
            </b>
            {!!success.paper.incompletePages?.length && (
              <span>
                Check pages {success.paper.incompletePages.join(", ")} in your
                original. Some text could be missing.
              </span>
            )}
            <div className="row">
              <Link href={"/questions?paper=" + success.paper.id}>
                Review questions
              </Link>
              <Link href="/analysis">Topic analysis</Link>
            </div>
          </div>
        )}
      </form>
      <section className="panel stack">
        <h2>Papers in {subjects.find((s) => s.id === subject)?.name}</h2>
        {!visible.length && <p>This subject has no papers yet.</p>}
        {visible.map((p) => (
          <article key={p.id} className="line row between">
            <div>
              <h3>
                <Link href={"/questions?paper=" + p.id}>{p.title}</Link>
              </h3>
              <small>
                {dateOf(p.createdAt)} ·{" "}
                {questions.filter((q) => q.paperId === p.id).length} questions
              </small>
            </div>
            <div className="row">
              {p.file && (
                <a
                  href={"/api/papers/" + p.id + "/file"}
                  className="plain"
                  download
                >
                  <Download /> PDF
                </a>
              )}
              <Remove
                path={"papers/" + p.id}
                prompt={"Delete " + p.title + " and its questions?"}
                refresh={async () => {
                  if (success?.paper.id === p.id) setSuccess(undefined);
                  await refresh();
                }}
              />
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
