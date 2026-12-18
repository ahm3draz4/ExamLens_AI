import { useEffect, useState } from "react";
import { api, issue } from "./client";
import { defaults, type Site } from "../lib/site";
import { Landing } from "./Landing";
type Management = {
  versions: Site[];
  draft: Site;
  site: Site;
  more: boolean;
  users: {
    id: string;
    name: string;
    disabled: boolean;
    materials: { id: string; blocked: boolean; count: number }[];
    issues: { id: string; text: string; resolved: boolean }[];
  }[];
};
const tabs = [
  "Overview",
  "Website Editor",
  "Users",
  "Study Materials",
  "Question Bank",
  "Subjects",
  "Analytics",
  "Feedback",
  "Settings",
];
export function Editor({ owner = false }: { owner?: boolean } = {}) {
  const [tab, T] = useState("Overview"),
    [data, D] = useState<Management>(),
    [content, C] = useState(defaults),
    [preview, V] = useState(false),
    [message, M] = useState(""),
    [busy, B] = useState(false),
    [page, P] = useState(0);
  useEffect(() => {
    api<Management>("manage")
      .then((x) => {
        D(x);
        C(x.draft);
      })
      .catch((e) => M(issue(e)));
  }, []);
  async function act(
    payload?: object,
    key?: "logo" | "illustration" | "favicon",
    offset = page,
  ) {
    B(true);
    M("");
    try {
      if (payload) {
        const result = await api<{ content?: Site; url?: string }>(
          "manage",
          payload,
        );
        if (result.url && key) {
          C({ ...content, [key]: result.url });
          M("Uploaded. Publish to display this image.");
          return;
        }
        if (result.content) C(result.content);
      }
      D(await api<Management>("manage?page=" + offset));
      P(offset);
      if (payload) M("Changes saved.");
    } catch (e) {
      M(issue(e));
    } finally {
      B(false);
    }
  }
  const fields = (Object.keys(defaults) as (keyof Site)[]).filter((k) =>
    tab === "Subjects"
      ? k === "categories"
      : !["categories", "logo", "illustration", "favicon"].includes(k),
  );
  return (
    <section className="panel stack lens">
      <nav aria-label="Admin sections" className="row">
        {tabs.map((t) => (
          <button
            key={t}
            className={tab === t ? "btn" : "plain"}
            aria-pressed={tab === t}
            onClick={() => {
              T(t);
              if (data) M("");
              if (["Question Bank", "Analytics"].includes(t))
                document
                  .getElementById(t === "Analytics" ? "metrics" : "shared")
                  ?.scrollIntoView();
            }}
          >
            {t}
          </button>
        ))}
      </nav>
      <div role="status">{busy ? "Working…" : message}</div>
      {data && (
        <>
          {owner &&
            tab === "Settings" &&
            data.versions.map((v, i) => (
              <div key={i} className="line">
                {v.heading} · {v.announcement}
                <button
                  className="plain"
                  onClick={() => {
                    if (confirm("Restore this publication?"))
                      void act({ op: "restore", index: i, confirm: true });
                  }}
                >
                  Restore publication {i + 1}
                </button>
              </div>
            ))}
          {(tab === "Website Editor" || tab === "Subjects") && (
            <fieldset disabled={busy} className="stack">
              <legend>{tab}</legend>
              <p>
                Plain text only. Save and publish apply to the whole draft,
                including subjects.
              </p>
              <div className="lensGrid">
                {fields.map((k) => (
                  <label key={k}>
                    {k === "categories"
                      ? "Suggested subjects and categories, one per line"
                      : k
                          .replace(/([A-Z0-9])/g, " $1")
                          .replace(/^./, (x) => x.toUpperCase())}
                    <textarea
                      rows={k === "categories" ? 5 : 2}
                      value={content[k]}
                      onChange={(e) => C({ ...content, [k]: e.target.value })}
                    />
                  </label>
                ))}
              </div>
              {tab === "Website Editor" &&
                (["logo", "illustration", "favicon"] as const).map((k) => (
                  <label key={k}>
                    Upload {k} · public JPEG or PNG
                    <input
                      type="file"
                      accept="image/png,image/jpeg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const form = new FormData();
                          form.set("file", file);
                          form.set("op", "image");
                          void act(form, k);
                        }
                      }}
                    />
                    {content[k] && (
                      <button
                        className="plain"
                        onClick={() => C({ ...content, [k]: "" })}
                      >
                        Restore default {k}
                      </button>
                    )}
                  </label>
                ))}
              <div className="row">
                <button className="plain" onClick={() => V(!preview)}>
                  {preview ? "Close preview" : "Preview"}
                </button>
                <button
                  className="plain"
                  onClick={() => act({ op: "draft", content })}
                >
                  Save draft
                </button>
                <button
                  className="btn"
                  onClick={() => act({ op: "publish", content })}
                >
                  Publish
                </button>
                <button
                  className="plain"
                  onClick={() => {
                    if (
                      confirm(
                        "Replace the live site and all draft fields with defaults?",
                      )
                    )
                      void act({ op: "reset" });
                  }}
                >
                  Reset to defaults
                </button>
              </div>
              {preview &&
                (tab === "Subjects" ? (
                  <pre>{content.categories}</pre>
                ) : (
                  <div className="preview">
                    <Landing site={content} />
                  </div>
                ))}
            </fieldset>
          )}
          {tab === "Settings" && (
            <>
              <p>
                Published content is live immediately. Drafts remain private
                until publication. Reset restores all original site content.
              </p>
              <button
                className="plain"
                onClick={() => {
                  C(data.site);
                  T("Website Editor");
                }}
              >
                Load published version into editor
              </button>
            </>
          )}
          {["Users", "Study Materials", "Feedback"].includes(tab) && (
            <fieldset disabled={busy} className="stack">
              <legend>{tab}</legend>
              {tab === "Study Materials" && (
                <p>
                  Only record identifiers and counts are shown. Pausing a
                  material prevents new generation and practice with its bank.
                </p>
              )}
              {tab === "Feedback" && (
                <p>
                  Student issue reports appear here. Rating totals appear below.
                </p>
              )}
              {data.users.map((u) => (
                <div key={u.id}>
                  {tab === "Users" && (
                    <div className="row between line">
                      <span>
                        {u.name} · {u.id.slice(0, 8)} ·{" "}
                        {u.disabled ? "Suspended" : "Active"}
                      </span>
                      <button
                        className="plain"
                        onClick={() => {
                          if (
                            confirm(
                              "Change account status and end current session?",
                            )
                          )
                            void act({
                              op: "account",
                              owner: u.id,
                              value: !u.disabled,
                            });
                        }}
                      >
                        {u.disabled ? "Reactivate" : "Suspend"}
                      </button>
                    </div>
                  )}
                  {tab === "Study Materials" &&
                    u.materials.map((m) => (
                      <div key={m.id} className="row between line">
                        {u.name} · {m.id.slice(0, 8)} · {m.count} generated
                        questions
                        <button
                          className="plain"
                          onClick={() =>
                            act({
                              op: "material",
                              owner: u.id,
                              id: m.id,
                              value: !m.blocked,
                            })
                          }
                        >
                          {m.blocked ? "Resume bank" : "Pause bank"}
                        </button>
                      </div>
                    ))}
                  {tab === "Feedback" &&
                    u.issues.map((i) => (
                      <div className="line row between" key={i.id}>
                        {i.text}
                        <button
                          className="plain"
                          onClick={() =>
                            act({
                              op: "issue",
                              owner: u.id,
                              id: i.id,
                              value: !i.resolved,
                            })
                          }
                        >
                          {i.resolved ? "Reopen" : "Resolve"}
                        </button>
                      </div>
                    ))}
                </div>
              ))}
              <div className="row">
                <button
                  disabled={!page}
                  onClick={() => act(undefined, undefined, page - 1)}
                >
                  Previous
                </button>{" "}
                Account page {page + 1}
                <button
                  disabled={!data.more}
                  onClick={() => act(undefined, undefined, page + 1)}
                >
                  Next
                </button>
              </div>
            </fieldset>
          )}
        </>
      )}
    </section>
  );
}
