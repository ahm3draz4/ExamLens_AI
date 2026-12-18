import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  AudioLines,
  BookOpen,
  ChartNoAxesColumn,
  FileText,
  PenLine,
  Plus,
  Sparkles,
} from "lucide-react";
import { Brand, StudyArt } from "../components/Brand";

import { defaults, type Site } from "../lib/site";
export function Landing({
  site,
  order = ["how", "modes", "faq"],
}: {
  site?: Site;
  order?: string[];
}) {
  const c = { ...defaults, ...site };
  const steps = [
    [FileText, c.feature1Title, c.feature1Body],
    [ChartNoAxesColumn, c.feature2Title, c.feature2Body],
    [BookOpen, c.feature3Title, c.feature3Body],
  ] as const;
  const faq = [
    [c.faq1Title, c.faq1Body],
    [c.faq2Title, c.faq2Body],
    [c.faq3Title, c.faq3Body],
    [c.faq4Title, c.faq4Body],
  ];

  return (
    <main
      className="landing"
      style={{ display: "flex", flexDirection: "column" }}
    >
      <header className="wrap topbar">
        <Brand logo={c.logo} />
        <nav aria-label="About ExamLens">
          <Link href="/how-it-works">How it works</Link>
          <a href="#modes">Practice modes</a>
          <a href="#faq">FAQ</a>
        </nav>
        <div className="row">
          <Link href="/login" className="login">
            Log in
          </Link>
          <Link href="/register" className="btn">
            Get started <ArrowRight />
          </Link>
        </div>
      </header>
      {c.announcement && <div className="notice">{c.announcement}</div>}
      <section className="wrap hero">
        <div>
          <span className="eyebrow">
            <Sparkles size={17} /> {c.banner}
          </span>
          <h1>
            {c.heading}
            <br />

            <em>
              {c.accent}
              <svg aria-hidden="true" viewBox="0 0 340 22">
                <path
                  d="M4 16Q124 -2 337 12Q195 5 59 21"
                  stroke="#ed8651"
                  fill="#ed8651"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              </svg>
            </em>
          </h1>
          <p>{c.description}</p>
          <div className="row">
            <Link href="/register" className="btn large">
              Start studying <ArrowRight />
            </Link>
            <a className="how" href="#how">
              How it works <ArrowDown size={17} />
            </a>
          </div>
        </div>
        {c.illustration ? (
          <img className="study-art" src={c.illustration} alt="" />
        ) : (
          <StudyArt />
        )}
      </section>
      <section
        className="how-band"
        id="how"
        hidden={!order.includes("how")}
        style={{ order: order.indexOf("how") + 1 }}
      >
        <div className="wrap">
          <div className="eyebrow">How it works</div>
          <h2>{c.aboutTitle}</h2>
          <p>{c.about}</p>
          <div className="steps">
            {steps.map(([Icon, title, body], i) => (
              <article key={i}>
                <div className="row between">
                  <span className="icon">
                    <Icon />
                  </span>
                  <span className="number">0{i + 1}</span>
                </div>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section
        className="wrap block"
        id="modes"
        hidden={!order.includes("modes")}
        style={{ order: order.indexOf("modes") + 1 }}
      >
        <div className="eyebrow">Practice modes</div>
        <h2>Find your own way to answer.</h2>
        <div className="modes">
          <article>
            <PenLine size={34} />
            <h3>Written practice</h3>
            <p>{c.written}</p>
            <Link href="/written">
              Practice in writing <ArrowRight />
            </Link>
          </article>
          <article>
            <AudioLines size={34} />
            <h3>Viva room</h3>
            <p>{c.viva}</p>
            <Link href="/viva">
              Try a viva <ArrowRight />
            </Link>
          </article>
        </div>
      </section>
      <section
        className="wrap block"
        id="faq"
        hidden={!order.includes("faq")}
        style={{ order: order.indexOf("faq") + 1 }}
      >
        <h2>Common questions</h2>
        {faq.map(
          ([q, a], i) =>
            q && (
              <details key={i}>
                <summary>
                  {q} <Plus size={21} />
                </summary>
                <p>{a}</p>
              </details>
            ),
        )}
      </section>
      <footer style={{ order: 5 }} className="wrap row between">
        {c.social && (
          <a href={c.social} rel="noopener noreferrer">
            Social
          </a>
        )}
        <Brand logo={c.logo} />
        <span>{c.contact}</span>
        <span>{c.footer}</span>
        <Link href="/privacy">Privacy</Link>
        <a href="#">Back to top ↑</a>
      </footer>
    </main>
  );
}
