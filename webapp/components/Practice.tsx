import { useEffect, useRef, useState } from "react";
import { Mic, Volume2, ArrowRight, Square } from "lucide-react";
import { api, issue, type Question, type Attempt } from "./client";
import type { Data } from "./Workspace";
import { Assessment } from "./Questions";

export function Practice({
  stats,
  refresh,
  mode,
  speak,
}: Data & { mode: "viva" | "written"; speak: boolean }) {
  const params = new URLSearchParams(location.search);
  const initial = stats.questions.find(
    (q) => q.id === params.get("question") && q.reference,
  );
  const [question, setQuestion] = useState(initial);
  const [subject, setSubject] = useState(params.get("subject") || "");
  const [topic, setTopic] = useState(params.get("topic") || "");
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [result, setResult] = useState<Attempt>();
  const [done, setDone] = useState(false);
  const [answer, setAnswer] = useState("");
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [recording, setRecording] = useState(false);
  const recorder = useRef<MediaRecorder | null>(null);
  const live = useRef(true);
  const voice = mode === "viva";
  function read(text: string) {
    if (!window.speechSynthesis) {
      setError("Your browser cannot read this question aloud.");
      return;
    }
    speechSynthesis.cancel();
    speechSynthesis.speak(new SpeechSynthesisUtterance(text));
  }
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      window.speechSynthesis?.cancel();
      const r = recorder.current;
      if (r) {
        r.onstop = null;
        r.stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);
  useEffect(() => {
    if (question && voice && speak && window.speechSynthesis) {
      speechSynthesis.cancel();
      speechSynthesis.speak(new SpeechSynthesisUtterance(question.text));
    }
  }, [question, voice, speak]);
  async function next() {
    setBusy("Choosing a question…");
    setError("");
    try {
      const { question: q } = await api<{ question: Question }>(
        attempts.length ? "viva/next" : "viva/start",
        {
          topic: topic || undefined,
          subjectId: subject || undefined,
          exclude: attempts.map((a) => a.questionId),
        },
      );
      setQuestion(q);
      setResult(undefined);
      setAnswer("");
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy("");
    }
  }
  async function submit() {
    if (!question) return;
    setBusy("Checking your answer…");
    setError("");
    try {
      const { attempt } = await api<{ attempt: Attempt }>("grade", {
        questionId: question.id,
        answer,
        mode,
      });
      setResult(attempt);
      setAttempts([...attempts, attempt]);
      await refresh();
    } catch (e) {
      setError(issue(e));
    } finally {
      setBusy("");
    }
  }
  async function record() {
    setError("");
    if (recording) {
      recorder.current?.stop();
      return;
    }
    setBusy("Waiting for microphone…");
    let stream: MediaStream | undefined;
    try {
      window.speechSynthesis?.cancel();
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const r = new MediaRecorder(stream);
      recorder.current = r;
      const chunks: Blob[] = [];
      r.ondataavailable = (e) => chunks.push(e.data);
      const timer = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 115000);
      r.onstop = async () => {
        clearTimeout(timer);
        r.stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        if (!live.current) return;
        setBusy("Transcribing…");
        try {
          const body = new FormData();
          body.set("file", new Blob(chunks, { type: r.mimeType }), "voice");
          const { text } = await api<{ text: string }>("transcribe", body);
          setAnswer((prev) => (prev + " " + text).trim());
        } catch (e) {
          setError(issue(e));
        } finally {
          setBusy("");
        }
      };
      r.start();
      setRecording(true);
    } catch {
      stream?.getTracks().forEach((t) => t.stop());
      setError("Microphone unavailable. Check permission or type your answer.");
    } finally {
      setBusy("");
    }
  }
  const topics = [
    ...new Set(
      stats.questions
        .filter(
          (q) =>
            q.reference &&
            (!subject || subject === q.subjectId || q.subjectId === "bank"),
        )
        .map((q) => q.topic),
    ),
  ];
  if (done)
    return (
      <section className="panel stack">
        <h2>Session complete</h2>
        <p>
          {attempts.length} answers saved ·{" "}
          {attempts.filter((a) => a.review).length} to review
        </p>
        {attempts.map((a) => (
          <details key={a.id}>
            <summary>{a.question}</summary>
            <Assessment a={a} external={stats.external} />
          </details>
        ))}
        <button
          className="btn"
          onClick={() => {
            setAttempts([]);
            setQuestion(undefined);
            setResult(undefined);
            setDone(false);
            setError("");
          }}
        >
          New session
        </button>
      </section>
    );
  return (
    <section className="panel stack">
      {!question ? (
        <>
          <h2>Choose your focus</h2>
          <p>
            We prioritize topics from your papers and use the built-in bank when
            you have no matching questions with references.
          </p>
          <div className="pairs">
            <label>
              Subject
              <select
                value={subject}
                onChange={(e) => {
                  setSubject(e.target.value);
                  setTopic("");
                }}
              >
                <option value="">All subjects</option>
                <option value="bank">Built-in bank</option>
                {stats.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Topic
              <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                <option value="">Adaptive selection</option>
                {topics.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          </div>
          <button className="btn" disabled={!!busy} onClick={next}>
            Start {voice ? "viva" : "practice"} <ArrowRight />
          </button>
        </>
      ) : (
        <>
          <div className="row between">
            <span className="chip">{question.topic}</span>
            <small>Question {attempts.length + (result ? 0 : 1)}</small>
          </div>
          <h2>{question.text}</h2>
          {question.study && (
            <>
              <small>{question.source}</small>
              {question.study.choices.length > 0 && !result && (
                <div className="row">
                  {question.study.choices.map((c) => (
                    <button
                      key={c}
                      className="plain"
                      onClick={() => setAnswer(c)}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
          {result ? (
            <>
              <Assessment
                key={result.id}
                a={result}
                external={stats.external}
              />
              <div className="row">
                <button className="btn" disabled={!!busy} onClick={next}>
                  Next question <ArrowRight />
                </button>
                <button
                  className="plain"
                  onClick={() => setDone(true)}
                  disabled={!!busy}
                >
                  Finish session
                </button>
              </div>
            </>
          ) : (
            <>
              {voice && (
                <>
                  <div className="row">
                    <button
                      className="plain"
                      disabled={recording}
                      onClick={() => read(question.text)}
                    >
                      <Volume2 />
                      Read aloud
                    </button>
                    <button className="btn" disabled={!!busy} onClick={record}>
                      {recording ? (
                        <>
                          <Square /> Stop recording
                        </>
                      ) : (
                        <>
                          <Mic /> Record answer
                        </>
                      )}
                    </button>
                  </div>
                  <p>
                    Record up to 115 seconds. Stopping sends audio for
                    transcription. Review and edit the text below before
                    submitting.
                  </p>
                </>
              )}
              <label>
                Your answer
                <textarea
                  rows={6}
                  maxLength={4000}
                  disabled={!!busy || recording}
                  placeholder="Explain it in your own words…"
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                />
              </label>
              <div className="row between">
                <button
                  className="btn"
                  disabled={
                    !!busy ||
                    recording ||
                    !answer.trim() ||
                    answer.length > 4000
                  }
                  onClick={submit}
                >
                  Check answer <ArrowRight />
                </button>
                <small>{answer.length} / 4000</small>
              </div>
              <p>
                Automated grading can miss valid explanations. Check the
                reference before drawing conclusions.
              </p>
            </>
          )}
        </>
      )}
      {busy && <div role="status">{busy}</div>}
      {error && <div role="alert">{error}</div>}
    </section>
  );
}
