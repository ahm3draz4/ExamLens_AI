"use client";
import { Security } from "./Access";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesColumn,
  ChevronRight,
  CircleUserRound,
  Files,
  GraduationCap,
  History,
  LayoutDashboard,
  ListChecks,
  LoaderCircle,
  LogOut,
  Menu,
  Mic,
  PenLine,
  Settings,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import { Brand } from "./Brand";
import {
  api,
  dateOf,
  issue,
  labels,
  nav,
  type Stats,
  type User,
} from "./client";
import { Analysis, HistoryList, QuestionBank } from "./Questions";
import { Papers, Subjects } from "./Library";
import { Study } from "./Study";
import { Inbox, StudyFiles } from "./StudyFiles";
import { Admin } from "./Admin";
import { Practice } from "./Practice";

const icons = [
  LayoutDashboard,
  BookOpen,
  Files,
  ChartNoAxesColumn,
  ListChecks,
  PenLine,
  Mic,
  History,
  Settings,
  ShieldCheck,
  BookOpen,
  Files,
  ListChecks,
  ChartNoAxesColumn,
  BookOpen,
];
const labelsNav = [
  "Overview",
  "Subjects",
  "Past Paper Analyzer",
  "Topic analysis",
  "Question bank",
  "Written Practice",
  "VivaLens",
  "History",
  "Settings",
  "Administration",
  "StudyLens AI",
  "My Materials",
  "Mock Exams",
  "Progress",
  "Study files",
];

type Session = { user: User; stats: Stats };
export type Data = { stats: Stats; refresh: () => Promise<void> };

async function loadSession(): Promise<Session> {
  const { user } = await api<{ user: User }>("profile");
  const stats = await api<Stats>("stats");
  return { user, stats };
}
export function Workspace({ section }: { section: string }) {
  const [session, setSession] = useState<Session>();
  const [error, setError] = useState("");
  const [menu, setMenu] = useState(false);
  async function refresh() {
    setSession(await loadSession());
  }
  useEffect(() => {
    let active = true;
    loadSession()
      .then((next) => {
        if (active) setSession(next);
      })
      .catch((e) => {
        if (active) setError(issue(e));
      });
    const close = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenu(false);
    };
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("keydown", close);
    window.addEventListener("pageshow", restore);
    return () => {
      active = false;
      window.removeEventListener("keydown", close);
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  async function logout() {
    try {
      await api("auth/logout", {});
      location.replace("/login");
    } catch (e) {
      setMenu(false);
      setError(issue(e));
    }
  }
  if (!session)
    return (
      <main className="loading">
        {error ? (
          <div className="stack">
            <Brand />
            <div role="alert">{error}</div>
            <button onClick={() => location.reload()} className="btn">
              Try again
            </button>
            <Link href="/">Return home</Link>
          </div>
        ) : (
          <span className="row" role="status">
            <LoaderCircle className="spin" /> Loading your study space…
          </span>
        )}
      </main>
    );
  const { user, stats } = session;
  const data = { stats, refresh };
  const names = labelsNav.map((label, i) =>
    i === 10 && stats.navStudy ? stats.navStudy : label,
  );
  const heading = names[nav.indexOf(section)];
  const displayName = user.name.trim().split(/\s/)[0];
  return (
    <div className="workspace">
      <header className="mobilehead row between">
        <Brand />
        <button
          aria-label="Open navigation"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Menu />
        </button>
      </header>
      {menu && (
        <button
          aria-label="Close navigation"
          className="shade"
          onClick={() => setMenu(false)}
        />
      )}
      <aside className={menu ? "rail open" : "rail"}>
        <div className="row between">
          <Brand />
          <button
            className="mobilehead"
            aria-label="Close"
            onClick={() => setMenu(false)}
          >
            <X />
          </button>
        </div>
        <nav aria-label="Student workspace">
          {user.role === "owner" && (
            <Link href="/owner">Owner Control Center</Link>
          )}
          {[0, 14, 1, 2, 3, 10, 11, 4, 5, 6, 12, 13, 7, 8, 9].map((i) => {
            const route = nav[i];
            if (route === "admin" && user.role === "student") return null;
            const Icon = icons[i];
            return (
              <div key={route}>
                {[0, 5, 8].includes(i) && (
                  <div className="eyebrow">
                    {i === 0 ? "Workspace" : i === 5 ? "Practice" : "Account"}
                  </div>
                )}
                <Link
                  href={"/" + route}
                  onClick={() => setMenu(false)}
                  aria-current={route === section ? "page" : undefined}
                >
                  <Icon /> {names[i]}
                </Link>
              </div>
            );
          })}
        </nav>
        <div className="account">
          <Link href="/settings" className="row">
            <span className="avatar">
              {user.name.slice(0, 1).toUpperCase()}
            </span>
            <span>{user.name}</span>
          </Link>
          <button className="plain" onClick={logout}>
            <LogOut />
            Log out
          </button>
        </div>
      </aside>
      <main className="desk stack">
        <header className="row between">
          <div>
            <div className="eyebrow">
              <GraduationCap size={18} />{" "}
              {section === "dashboard" ? "Dashboard" : "My study space"}
            </div>
            <h1>
              {section === "dashboard" ? "Hello, " + displayName : heading}
            </h1>
          </div>
          {section === "dashboard" && (
            <Link className="btn" href="/papers">
              <Upload /> Add paper
            </Link>
          )}
        </header>
        {error && <div role="alert">{error}</div>}
        {stats.disabled.includes(
          section === "materials" ? "studylens" : section,
        ) ? (
          <div role="status">This feature is currently disabled.</div>
        ) : (
          <>
            {["studylens", "materials", "mock", "progress"].includes(
              section,
            ) && <Study {...data} section={section} />}
            {section === "dashboard" && (
              <>
                <Inbox {...data} />
                <Dashboard stats={stats} />
              </>
            )}
            {section === "files" && <StudyFiles {...data} />}
            {section === "subjects" && <Subjects {...data} />}
            {section === "papers" && <Papers {...data} />}
            {section === "analysis" && <Analysis stats={stats} />}
            {section === "questions" && <QuestionBank {...data} />}
            {(section === "written" || section === "viva") && (
              <Practice {...data} mode={section} speak={user.speak} />
            )}
            {section === "admin" && user.role !== "student" && <Admin />}
            {section === "history" && <HistoryList {...data} />}
            {section === "settings" && (
              <>
                <Preferences user={user} refresh={refresh} />
                <section className="panel">
                  <h2>Account access</h2>
                  <p>
                    {user.verified
                      ? "Verified email"
                      : "Email verification not recorded"}{" "}
                    · One active session. Signing in again revokes this session.
                  </p>
                  <details>
                    <summary>Recent logins</summary>
                    {user.logins.map((t) => (
                      <p key={t}>{new Date(t).toLocaleString()}</p>
                    ))}
                  </details>
                </section>
                {user.role !== "student" && <Security active={user.factor} />}
              </>
            )}
          </>
        )}
        <footer className="row between">
          <Link href="/privacy">Privacy and study data</Link>
          <span>ExamLens AI</span>
        </footer>
      </main>
    </div>
  );
}

function Dashboard({ stats }: { stats: Stats }) {
  const { subjects, papers, questions, attempts } = stats;
  const uploaded = questions.filter((q) => q.subjectId !== "bank");
  const ready = uploaded.filter((q) => q.reference);
  const recent = [...attempts]
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, 4);
  const groups = [
    ["Subjects", subjects.length, BookOpen, "subjects"],
    ["Past papers", papers.length, Files, "papers"],
    ["Your questions", uploaded.length, ListChecks, "questions"],
    ["Answers given", attempts.length, PenLine, "history"],
  ] as const;
  const action = !subjects.length
    ? [
        "Make a space for your subject.",
        "Start with one course, then add a paper to see the topics that come up most.",
        "Create a subject",
        "subjects",
      ]
    : !papers.length
      ? [
          "Bring your first paper.",
          "Upload a PDF or paste the questions to get a topic breakdown.",
          "Add paper",
          "papers",
        ]
      : !ready.length
        ? [
            "Get your questions ready.",
            "Check the extracted text and add trusted references to unlock grading.",
            "Review questions",
            "questions",
          ]
        : [
            "Choose what to revise.",
            "See how often each topic appears and use your previous answers to guide your next practice.",
            "View topic analysis",
            "analysis",
          ];
  return (
    <>
      <section className="feature">
        <div className="stack">
          <h2>{action[0]}</h2>
          <p>{action[1]}</p>
          <Link href={"/" + action[3]} className="btn">
            {action[2]}
            <ArrowRight />
          </Link>
        </div>
        <div className="stamp" aria-hidden="true">
          <BookOpen />
        </div>
      </section>
      <div className="metrics">
        {groups.map(([title, count, Icon, path]) => (
          <Link key={title} className="panel" href={"/" + path}>
            <Icon />
            <strong>{count}</strong>
            <span>{title}</span>
          </Link>
        ))}
      </div>
      <div className="pairs">
        <section className="panel stack">
          <h2>Practice now</h2>
          <p>
            {ready.length
              ? "Work through your questions or try the built-in question bank."
              : "You can try the built-in question bank before uploading a paper."}
          </p>
          {(["written", "viva"] as const).map((m) => (
            <Link className="line row" key={m} href={"/" + m}>
              {m === "viva" ? <Mic /> : <PenLine />}
              {labels[m]}
              <ChevronRight />
            </Link>
          ))}
        </section>
        <section className="panel stack">
          <div className="row between">
            <h2>Recent answers</h2>
            <Link href="/history">View all</Link>
          </div>
          {recent.length ? (
            recent.map((a) => (
              <Link className="line" href="/history" key={a.id}>
                <b>{a.topic}</b>
                <small>
                  {a.review ? "Needs review" : labels[a.label]} ·{" "}
                  {dateOf(a.createdAt)}
                </small>
              </Link>
            ))
          ) : (
            <p>After your first answer, find your latest feedback here.</p>
          )}
        </section>
      </div>
    </>
  );
}

function Preferences({
  user,
  refresh,
}: {
  user: User;
  refresh: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setNotice("");
    setError("");
    try {
      await api(
        "profile",
        { name: data.get("name"), speak: data.has("speak") },
        "PATCH",
      );
      await refresh();
      setNotice("Preferences saved.");
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="panel stack narrow" onSubmit={save}>
      <h2 className="row">
        <CircleUserRound />
        Your profile
      </h2>
      <label>
        Email address
        <input value={user.email} readOnly />
      </label>
      <label>
        Name
        <input name="name" defaultValue={user.name} required maxLength={120} />
      </label>
      <label className="check">
        <input type="checkbox" name="speak" defaultChecked={user.speak} />
        Read viva questions aloud automatically
      </label>
      <p>
        Your device’s voice settings control how the question sounds. You can
        also play a question manually during a viva.
      </p>
      {notice && <div role="status">{notice}</div>}
      {error && <div role="alert">{error}</div>}
      <button className="btn" disabled={busy}>
        {busy ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}
