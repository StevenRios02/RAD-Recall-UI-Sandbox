"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import {
  calculateIntakeResults,
  createIntakeSession,
  INTAKE_CONFIG,
  type IntakeSelection,
  type IntakeSession,
} from "@/lib/practice/intake";

function subscribe(onChange: () => void) { queueMicrotask(onChange); return () => {}; }
function getClientSnapshot() { return true; }
function getServerSnapshot() { return false; }

async function updateIntakeLease(action: "touch" | "end", sessionId: string) {
  const response = await fetch("/api/practice/intake-assessment", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, sessionId }),
    cache: "no-store",
    keepalive: action === "end",
  });
  const payload = await response.json() as { data?: { kind?: "active" | "expired" | "ended"; sessionId?: string }; error?: string };
  if (!response.ok) throw new Error(payload.error ?? "The Intake session could not be updated.");
  return payload.data;
}

export function IntakeDiagnosticSession({ selection, sessionId = null, sessionExpiredOnLoad = false }: {
  selection: IntakeSelection | null;
  sessionId?: string | null;
  sessionExpiredOnLoad?: boolean;
}) {
  // TODO: Production scoring and persistence move server-side with immutable attempts in the shared assessment-persistence phase.
  const router = useRouter();
  const hydrated = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);
  const initialSession = useMemo(() => (
    hydrated && selection?.available ? createIntakeSession(selection.questions) : null
  ), [hydrated, selection]);
  const [sessionOverride, setSessionOverride] = useState<IntakeSession | null>(null);
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState<number | null>(null);
  const [lifecycleError, setLifecycleError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(sessionExpiredOnLoad);
  const [sessionEnded, setSessionEnded] = useState(false);
  const [forfeiting, setForfeiting] = useState(false);
  const releasedRef = useRef(false);
  const session = sessionOverride ?? initialSession;

  useEffect(() => {
    releasedRef.current = false;
    if (!sessionId) return;
    const touch = () => {
      if (releasedRef.current) return;
      void updateIntakeLease("touch", sessionId).then((data) => {
        if (data?.kind === "active") {
          setLifecycleError("");
        } else if (data?.kind === "expired") {
          setSessionExpired(true);
        } else {
          releasedRef.current = true;
          setSessionEnded(true);
        }
      }).catch(() => setLifecycleError("Your Intake session could not be confirmed. Reconnect before continuing."));
    };
    const interval = window.setInterval(touch, 5 * 60 * 1000);
    return () => window.clearInterval(interval);
  }, [sessionId]);

  async function keepLease(): Promise<boolean> {
    if (!sessionId) return true;
    if (releasedRef.current) return false;
    try {
      const data = await updateIntakeLease("touch", sessionId);
      if (data?.kind === "active") {
        setLifecycleError("");
        return true;
      }
      if (data?.kind === "expired") setSessionExpired(true);
      else {
        releasedRef.current = true;
        setSessionEnded(true);
      }
      return false;
    } catch {
      setLifecycleError("Your Intake session could not be confirmed. Reconnect before continuing.");
      return false;
    }
  }

  async function finishLease(): Promise<boolean> {
    if (!sessionId || releasedRef.current) return true;
    try {
      await updateIntakeLease("end", sessionId);
      releasedRef.current = true;
      setLifecycleError("");
      return true;
    } catch {
      setLifecycleError("Your Intake session could not be finalized. Try again before leaving.");
      return false;
    }
  }

  async function leavePractice(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!sessionId) return;
    event.preventDefault();
    if (await finishLease()) router.push("/practice");
  }

  async function forfeitExpiredSession() {
    if (!sessionId || forfeiting) return;
    setForfeiting(true);
    if (await finishLease()) router.push("/practice");
    setForfeiting(false);
  }

  async function retrySessionCheck() {
    if (await keepLease()) setLifecycleError("");
  }

  if (selection === null) {
    return <Unavailable title="Intake Diagnostic unavailable"><p>The approved private question set is unavailable. Please try again later.</p></Unavailable>;
  }
  if (sessionEnded) {
    return <Unavailable title="Intake session ended"><p>This Intake session was already ended. Return to Practice to choose your next assessment.</p></Unavailable>;
  }
  if (sessionExpired) {
    return <Unavailable title="Intake session paused">
      <p>This Intake session was inactive for more than 30 minutes. It still holds your assessment slot. Explicitly forfeit it before starting another assessment.</p>
      {lifecycleError && <p role="alert" className="practice-error">{lifecycleError}</p>}
      <button className="button button-primary" disabled={forfeiting} onClick={() => void forfeitExpiredSession()}>
        {forfeiting ? "Forfeiting session…" : "Forfeit Intake and return to Practice"}
      </button>
    </Unavailable>;
  }
  if (lifecycleError && sessionId) {
    return <Unavailable title="Intake session unconfirmed">
      <p>Your Intake session could not be confirmed. Reconnect before continuing.</p>
      <button className="button button-secondary" onClick={() => void retrySessionCheck()}>Retry session check</button>
    </Unavailable>;
  }
  if (!selection.available) {
    return <Unavailable title="Intake Diagnostic unavailable">
      <p>There are not enough eligible questions in every required domain. This diagnostic needs {INTAKE_CONFIG.questionsPerDomain} per domain.</p>
      <ul>{selection.insufficientDomains.map(({ domain, available }) => <li key={domain}>{domain}: {available} eligible {available === 1 ? "question" : "questions"} available</li>)}</ul>
    </Unavailable>;
  }
  if (!session) {
    return <div className="page-stack" aria-busy="true"><p className="page-eyebrow">PRACTICE · INTAKE DIAGNOSTIC</p><h1 className="page-title">Intake Diagnostic</h1><p role="status">Starting your diagnostic…</p></div>;
  }
  const activeSession = session;
  if (activeSession.complete) return <IntakeResults session={activeSession} onRestart={() => router.push(`/practice/intake?restart=${Date.now()}`)} />;

  const index = activeSession.currentIndex;
  const question = activeSession.questions[index];
  const response = activeSession.responses[index];
  const submitted = response !== null;
  const isCorrect = response?.selectedChoiceIndex === question.correct;

  async function submitAnswer() {
    if (submitted || selectedChoiceIndex === null) return;
    if (!(await keepLease())) return;
    const responses = [...activeSession.responses];
    responses[index] = { questionId: question.id, selectedChoiceIndex };
    setSessionOverride({ ...activeSession, responses });
  }
  async function advance() {
    if (!submitted) return;
    if (index === activeSession.questions.length - 1) {
      if (!(await finishLease())) return;
      setSessionOverride({ ...activeSession, complete: true });
      return;
    }
    if (!(await keepLease())) return;
    setSelectedChoiceIndex(null);
    setSessionOverride({ ...activeSession, currentIndex: index + 1 });
  }

  const selectedExplanation = response && !isCorrect
    ? question.optionExplanations?.[response.selectedChoiceIndex]?.trim()
    : undefined;

  return (
    <div className="page-stack quick-session-stack">
      <div className="session-topline"><Link className="quiet-link" href="/practice" onClick={(event) => void leavePractice(event)}>← Exit practice</Link><span>INTAKE DIAGNOSTIC</span></div>
      <p className="practice-unsaved-notice">Intake results are not saved yet. Keep this tab open to finish your session.</p>
      <div className="progress-line"><span>Question {index + 1} of {INTAKE_CONFIG.totalQuestions}</span><span>{Math.round(((index + 1) / INTAKE_CONFIG.totalQuestions) * 100)}%</span></div>
      <div className="progress-track" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={INTAKE_CONFIG.totalQuestions} aria-label="Intake Diagnostic progress"><span style={{ width: `${((index + 1) / INTAKE_CONFIG.totalQuestions) * 100}%` }} /></div>
      <article className="question-panel">
        <div className="question-meta" aria-label="Question details"><span>{question.contentCategory}</span><span>{question.topic}</span><span>{question.difficulty}</span></div>
        <h1 className="question-title">{question.question}</h1>
        <fieldset className="answer-list" disabled={submitted || Boolean(lifecycleError)}>
          <legend className="sr-only">Choose one answer</legend>
          {question.choices.map((choice, choiceIndex) => {
            const correct = submitted && choiceIndex === question.correct;
            const wrongPick = submitted && response?.selectedChoiceIndex === choiceIndex && !isCorrect;
            return <label className={`answer-option${selectedChoiceIndex === choiceIndex ? " answer-selected" : ""}${correct ? " answer-correct" : ""}${wrongPick ? " answer-wrong" : ""}`} key={`${question.id}-${choiceIndex}`}>
              <input type="radio" name={`intake-answer-${question.id}`} value={choiceIndex} checked={submitted ? response?.selectedChoiceIndex === choiceIndex : selectedChoiceIndex === choiceIndex} onChange={() => setSelectedChoiceIndex(choiceIndex)} />
              <span className="answer-letter">{String.fromCharCode(65 + choiceIndex)}</span><span>{choice}</span>
              {correct && <span className="answer-status">✓ Correct answer</span>}{wrongPick && <span className="answer-status">Your answer</span>}
            </label>;
          })}
        </fieldset>
        {lifecycleError && <div role="alert" className="practice-error"><p>{lifecycleError}</p><button className="button button-secondary" onClick={() => void retrySessionCheck()}>Retry session check</button></div>}
        {!submitted ? <div className="question-actions"><span className="helper-copy">Select one answer to continue.</span><button className="button button-primary" disabled={selectedChoiceIndex === null || Boolean(lifecycleError)} onClick={() => void submitAnswer()}>Check answer <span aria-hidden="true">→</span></button></div> : <>
          <section className={`feedback-box ${isCorrect ? "feedback-good" : "feedback-needs-work"}`} role="status" aria-live="polite">
            <div className="feedback-heading"><span className="feedback-symbol" aria-hidden="true">{isCorrect ? "✓" : "!"}</span><strong>{isCorrect ? "Correct" : "Incorrect"}</strong></div>
            <p className="quick-correct-answer"><strong>Correct answer:</strong> {question.choices[question.correct]}</p>
            {selectedExplanation && <p className="quick-option-explanation"><strong>Why your choice was incorrect:</strong> {selectedExplanation}</p>}
            <h2>Explanation</h2><p>{question.explanation}</p>
          </section>
          <div className="question-actions"><span className="helper-copy">Your answer is locked for this question.</span><button className="button button-primary" onClick={() => void advance()}>{index === activeSession.questions.length - 1 ? "View results" : "Next question"}<span aria-hidden="true">→</span></button></div>
        </>}
      </article>
    </div>
  );
}

function Unavailable({ title, children }: { title: string; children: React.ReactNode }) {
  return <div className="page-stack"><p className="page-eyebrow">PRACTICE · INTAKE DIAGNOSTIC</p><h1 className="page-title">{title}</h1><section className="practice-unavailable" role="alert">{children}</section><Link href="/practice" className="quiet-link">← Back to Practice</Link></div>;
}

export function IntakeResults({ session, onRestart }: { session: IntakeSession; onRestart: () => void }) {
  const results = calculateIntakeResults(session);
  return <div className="page-stack">
    <p className="page-eyebrow">PRACTICE · SESSION RESULTS</p><h1 className="page-title">Intake Diagnostic results</h1>
    <p className="page-subtitle">This is a starting snapshot, not a readiness score.</p>
    <p className="practice-unsaved-notice">Session results — not saved.</p>
    <section className="results-hero" aria-label="Intake Diagnostic score"><div><span className="results-kicker">SESSION-ONLY BASELINE</span><p className="score-number">{results.correct}<span>/{results.total}</span></p><p className="results-caption">{results.percentage}% correct</p></div><div className="score-ring" aria-label={`${results.percentage}%`}><strong>{results.percentage}<small>%</small></strong></div></section>
    <section className="missed-panel" aria-labelledby="intake-domain-heading"><div className="panel-heading"><div><p className="panel-kicker">DOMAIN BREAKDOWN</p><h2 id="intake-domain-heading">Your session by domain</h2></div></div><ul className="intake-domain-list">{results.domains.map(({ domain, correct, denominator, percentage }) => <li key={domain}><strong>{domain}</strong><span>{correct} / {denominator}</span><span>{percentage}%</span></li>)}</ul></section>
    <section className="missed-panel" aria-labelledby="intake-missed-heading"><div className="panel-heading"><div><p className="panel-kicker">CURRENT SESSION</p><h2 id="intake-missed-heading">Missed questions</h2></div></div>
      {results.domains.every((domain) => domain.missed.length === 0) ? <p className="missed-empty">No missed questions in this session.</p> : results.domains.map(({ domain, missed }) => missed.length > 0 && <div key={domain}><h3 className="intake-missed-domain">{domain}</h3><ol className="missed-list">{missed.map(({ question }) => <li key={question.id}><div><p className="missed-category">{question.topic}</p><h3>{question.question}</h3><p className="keyed-answer">Correct answer: {question.choices[question.correct]}</p></div></li>)}</ol></div>)}
    </section>
    <div className="results-actions"><button className="button button-primary" onClick={onRestart}>Start another intake diagnostic</button><Link className="button button-secondary" href="/practice">Back to Practice</Link></div>
  </div>;
}
