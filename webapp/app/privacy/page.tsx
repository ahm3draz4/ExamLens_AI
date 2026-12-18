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
          to Groq or a free model through OpenRouter. Free services may keep
          inputs for training. Leave consent unchecked for private material.
          Usage logs retain identifiers, timing and counts for up to 90 days.
          They exclude passage text.
        </p>
        <p>
          Optional topic coaching shares the topic and up to four past
          questions. Optional answer review shares only the selected question,
          response and reference. These calls require separate consent. They do
          not change your trained-model grade. Source labels and account
          identifiers are excluded from provider prompts. For local processing,
          leave external consent off.
        </p>
        <h2>Study materials and administration</h2>
        <p>
          My Materials stores private PDFs, page text, generated questions and
          practice history. Removing a material also removes its generated bank
          and associated results. Administrators can see account names, status,
          material identifiers, question counts and reports you submit. Keep
          sensitive information out of issue reports.
        </p>
        <h2>Traffic and usage</h2>
        <p>
          We measure page visits, visible time and registration conversion using
          a random first-party browser identifier that expires after 90 days and
          a short-lived registration cookie. Do Not Track disables this traffic
          measurement. We keep feature counts and service activity for up to 90
          days.
        </p>
        <h2>Feedback and privacy</h2>
        <p>
          Feedback can be anonymous. Signed-in reports link to your account. The
          owner may inspect a disputed item and response. Only feedback text
          with publication consent and owner approval can appear publicly.
          Feedback and account records remain until removed. Request deletion or
          withdraw consent via Feedback, including a contact address for
          identity checks. Never send a password or code.
        </p>
        <p>
          We store a random tab identifier, page path, broad referral source and
          screen size without fingerprinting. Where configured, Google supplies
          verified identity and the email provider processes transactional
          messages.
        </p>
        <h2>Terms of use</h2>
        <p>
          Upload only materials you may use. Keep personal and confidential data
          out of study files. Check source citations and calculations.
          Predictions and grades can be wrong. Do not use this service for
          official grading or unauthorized exam assistance.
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
