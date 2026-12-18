import { Brand } from "../../components/Brand";
import Link from "next/link";
export default function Privacy() {
  return (
    <main className="wrap privacy">
      <Brand />
      <article className="stack">
        <h1>Privacy and study data</h1>
        <p>
          Use only material you have permission to upload. Remove personal
          details, student IDs and confidential content before sharing a paper
          or an answer.
        </p>
        <h2>What stays in your account</h2>
        <p>
          Your account details, preferences, subjects, papers, extracted
          questions, references, practice attempts and feedback support your
          personal dashboard and study history. Sign out on shared computers.
        </p>
        <h2>How processing works</h2>
        <p>
          The application uses a database for records and private storage for
          uploaded files. Question text, references and responses may be sent to
          an inference service for analysis. Voice input is optional. Starting a
          recording requests microphone access. Stopping it sends the clip for
          transcription. Review the transcript before grading. Device speech
          synthesis may use your browser’s voice provider.
        </p>
        <h2>Optional external teaching</h2>
        <p>
          StudyLens searches your subject materials within ExamLens. With
          per-request consent, it may send your question and up to five excerpts
          to Gemini or Groq. Free services may keep inputs for training. Leave
          consent unchecked for private material. Usage logs retain identifiers,
          timing and counts for up to 90 days. They exclude passage text.
        </p>
        <h2>Study materials and administration</h2>
        <p>
          My Materials stores private PDFs, page text, generated questions and
          practice history. Removing a material also removes its generated bank
          and associated results. Administrators can see account names, status,
          material identifiers, question counts and reports you submit. Keep
          sensitive information out of issue reports.
        </p>
        <h2>Your controls</h2>
        <p>
          Use Papers to remove uploaded papers or Subjects to remove a subject.
          Use Settings to edit your profile or disable automatic reading. Choose
          written practice to avoid recording audio. Automated feedback is for
          revision only.
        </p>
        <Link href="/">Return home</Link>
      </article>
    </main>
  );
}
