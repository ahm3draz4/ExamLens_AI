import { Editor } from "./Editor";
import { useEffect, useState, type FormEvent } from "react";
import { api, issue, type Question } from "./client";

type Overview = {
  usage: Record<string, number>;
  entries: Question[];
  models: Record<string, string | null> | null;
};
const metrics: Record<string, string> = {
  users: "Accounts",
  subjects: "Subjects",
  papers: "Papers",
  answers: "Attempts",
};

export function Admin() {
  return (
    <>
      <Editor />
      <AdminSummary />
    </>
  );
}
export function AdminSummary() {
  const [info, setInfo] = useState<Overview>();
  const [edit, setEdit] = useState<Question>();
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<Overview>("admin")
      .then(setInfo)
      .catch((e) => setMessage(issue(e)));
  }, []);
  async function update(id?: string, data?: object) {
    if (!data && !window.confirm("Remove this question from the shared bank?"))
      return;
    setBusy(true);
    setMessage("");
    try {
      await api(
        id ? "admin/" + id : "admin",
        data,
        !data ? "DELETE" : id ? "PATCH" : "POST",
      );
      setEdit(undefined);
      setInfo(await api<Overview>("admin"));
      setMessage(data ? "Question published." : "Question removed.");
    } catch (e) {
      setMessage(issue(e));
    } finally {
      setBusy(false);
    }
  }
  function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    void update(edit?.id, Object.fromEntries(new FormData(form)));
  }
  if (!info)
    return <div role="status">{message || "Checking model availability…"}</div>;
  return (
    <>
      <section id="metrics" className="metrics">
        {Object.entries(metrics).map(([key, value]) => (
          <div key={key} className="panel">
            {value}
            <strong>{info.usage[key]}</strong>
          </div>
        ))}
      </section>
      <div className="adminOverview">
        <section className="panel stack">
          <h2>Feedback overview</h2>
          <p>
            Totals across all accounts. Student responses and private documents
            stay in their own workspaces.
          </p>
          <div className="line row between">
            Marked helpful <strong>{info.usage.helpful}</strong>
          </div>
          <div className="line row between">
            Marked unhelpful <strong>{info.usage.flagged}</strong>
          </div>
          <div className="line row between">
            Model review flags <strong>{info.usage.reviews}</strong>
          </div>
        </section>
        <section className="panel stack">
          <h2>Service status</h2>
          <p>
            Database connected ·{" "}
            {info.models
              ? "Model service connected"
              : "Model service unavailable"}
          </p>
          {Object.entries(info.models ?? {}).map(([name, value]) => (
            <div className="line" key={name}>
              <b>{name.replaceAll("_", " ")}</b>
              <br />
              {value || "Unavailable"}
            </div>
          ))}
        </section>
      </div>
      <div id="shared" />
      <form
        className="panel stack"
        key={(edit?.id || "new") + info.entries.length}
        onSubmit={publish}
      >
        <h2>{edit ? "Edit shared question" : "Publish a practice question"}</h2>
        <p>
          All students can read these questions. Use original material with a
          checked reference and no personal details.
        </p>
        <div className="adminOverview">
          <label>
            Academic subject or topic
            <input
              name="topic"
              required
              maxLength={120}
              defaultValue={edit?.topic}
            />
          </label>
          <label>
            Source citation
            <input
              name="source"
              required
              maxLength={120}
              defaultValue={edit?.source}
            />
          </label>
          <label>
            Question
            <textarea
              name="text"
              required
              maxLength={4000}
              defaultValue={edit?.text}
            />
          </label>
          <label>
            Verified reference
            <textarea
              name="reference"
              required
              maxLength={4000}
              defaultValue={edit?.reference}
            />
          </label>
        </div>
        <div className="row">
          <button className="btn" disabled={busy}>
            {busy ? "Saving…" : edit ? "Save revision" : "Publish question"}
          </button>
          {edit && (
            <button type="button" onClick={() => setEdit(undefined)}>
              Cancel
            </button>
          )}
        </div>
        <p role="status">{message}</p>
      </form>
      <section className="panel stack">
        <h2>Shared additions · {info.entries.length}</h2>
        {info.entries.map((q) => (
          <article key={q.id} className="line stack">
            <b>
              {q.topic} · {q.source}
            </b>
            {q.text}
            <p>{q.reference}</p>
            <div className="row">
              <button
                className="plain"
                disabled={busy}
                onClick={() => {
                  setEdit(q);
                  document.querySelector("form")?.scrollIntoView();
                }}
              >
                Edit question
              </button>
              <button
                className="plain"
                disabled={busy}
                onClick={() => update(q.id)}
              >
                Remove
              </button>
            </div>
          </article>
        ))}
      </section>
    </>
  );
}
