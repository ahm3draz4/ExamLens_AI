import Link from "next/link";
import { Brand } from "@/components/Brand";
export default function How() {
  return (
    <main className="wrap privacy">
      <Brand />
      <article className="stack">
        <div className="eyebrow">Study guide</div>
        <h1>From a past paper to your next viva</h1>
        <h2>1. Build your library</h2>
        <p>
          Create a subject. Upload a permitted text PDF under 4 MB, or paste
          numbered questions. Check each extracted question against the original
          in the question bank. For scanned pages, use text if extraction fails.
        </p>
        <h2>2. Choose a revision priority</h2>
        <p>
          Topic analysis counts past appearances and links similar wording.
          Syllabus matches and earlier practice influence what comes first.
          Review unknown topics by hand. Patterns cannot predict the next exam.
        </p>
        <h2>3. Check the source</h2>
        <p>
          Add an instructor-approved answer, or start with the built-in bank.
          Written practice and viva use the same references. Record a short
          English response if voice is available and correct the transcript
          before grading.
        </p>
        <h2>4. Reflect and retry</h2>
        <p>
          Check feedback against your reference, rate it and revisit difficult
          topics in History. The suggested class can be wrong, especially on
          partial answers. It is never an exam mark.
        </p>
        <Link href="/register" className="btn">
          Create a study space
        </Link>
        <Link href="/">Back to home</Link>
      </article>
    </main>
  );
}
