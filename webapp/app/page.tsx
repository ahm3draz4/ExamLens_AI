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

const steps = [
  [
    FileText,
    "Bring your papers",
    "Upload a PDF or paste the questions. Check the extracted text against the original and make any corrections.",
  ],
  [
    ChartNoAxesColumn,
    "Find the patterns",
    "See which topics recur, compare similar questions and choose what deserves your attention next.",
  ],
  [
    BookOpen,
    "Practice what matters",
    "Use a trusted reference answer, try a question and revisit your feedback the next time you study.",
  ],
] as const;
const faq = [
  [
    "Can I start without a past paper?",
    "Yes. Open the question bank to try the built-in computer science questions. Upload your own papers when you want to explore topic patterns.",
  ],
  [
    "Can ExamLens predict my exam?",
    "No. Recurring topics are a guide to what you’ve studied, not a forecast. Always check your full syllabus.",
  ],
  [
    "How do I get useful feedback?",
    "Choose a question with a reference answer or add one from your course materials. Compare suggestions with that source. Automated feedback can be wrong and does not count towards your course grade.",
  ],
  [
    "Do I need a microphone?",
    "No. Type any answer, including in a viva. If voice transcription is available, you can check and edit the transcript before submitting it.",
  ],
];
export default function Home() {
  return (
    <main className="landing">
      <header className="wrap topbar">
        <Brand />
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
      <section className="wrap hero">
        <div>
          <span className="eyebrow">
            <Sparkles size={17} /> AI study companion
          </span>
          <h1>
            Turn past papers
            <br />
            into{" "}
            <em>
              practice.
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
          <p>
            Spot recurring topics in your computer science exams, then practice
            your answers in writing or out loud with a personal viva coach.
          </p>
          <div className="row">
            <Link href="/register" className="btn large">
              Start studying <ArrowRight />
            </Link>
            <a className="how" href="#how">
              How it works <ArrowDown size={17} />
            </a>
          </div>
        </div>
        <StudyArt />
      </section>
      <section className="how-band" id="how">
        <div className="wrap">
          <div className="eyebrow">How it works</div>
          <h2>From exam paper to study plan.</h2>
          <div className="steps">
            {steps.map(([Icon, title, body], i) => (
              <article key={title}>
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
      <section className="wrap block" id="modes">
        <div className="eyebrow">Practice modes</div>
        <h2>Find your own way to answer.</h2>
        <div className="modes">
          <article>
            <PenLine size={34} />
            <h3>Written practice</h3>
            <p>
              Take time to unpack a question, type your reasoning and compare it
              with a reference answer.
            </p>
            <Link href="/written">
              Practice in writing <ArrowRight />
            </Link>
          </article>
          <article>
            <AudioLines size={34} />
            <h3>Viva room</h3>
            <p>
              Listen to a question, rehearse your explanation and review each
              transcript before you submit.
            </p>
            <Link href="/viva">
              Try a viva <ArrowRight />
            </Link>
          </article>
        </div>
      </section>
      <section className="wrap block" id="faq">
        <h2>Common questions</h2>
        {faq.map(([q, a]) => (
          <details key={q}>
            <summary>
              {q} <Plus size={21} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <footer className="wrap row between">
        <Brand />
        <Link href="/privacy">Privacy</Link>
        <a href="#">Back to top ↑</a>
      </footer>
    </main>
  );
}
