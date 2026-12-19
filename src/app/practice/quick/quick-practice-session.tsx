"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import styles from "../phase3-practice.module.css";
import { activeAssessmentHref, type ActiveAssessment } from "@/lib/assessments/active-assessment";
import {
  quickPracticeAttemptPayloadSchema,
  type QuickPracticeAnswerDto,
  type QuickPracticeQuestionDto,
} from "@/lib/practice/quick-practice-protocol";

type SessionState = "loading" | "active" | "answered" | "unavailable" | "failed" | "blocked";

function focusSessionContent(target: HTMLElement | null) {
  if (!target) return;
  target.focus({ preventScroll: true });
  const { top, bottom } = target.getBoundingClientRect();
  if (top === bottom) return;
  const headerBottom = target.closest(".dashboard-glass")?.querySelector(".topbar")?.getBoundingClientRect().bottom ?? 0;
  const visibleTop = Math.max(headerBottom, 0);
  if (top < visibleTop + 8 || Math.min(top + 48, bottom) > window.innerHeight - 8) {
    target.scrollIntoView({ block: "start", behavior: "instant" });
  }
}

async function sendAction(action: object, keepalive = false) {
  const response = await fetch("/api/practice/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),
    cache: "no-store",
    keepalive,
  });
  const payload = await response.json() as { data?: unknown; error?: string };
  if (!response.ok) throw new Error(payload.error ?? "Quick Practice could not complete that action.");
  return payload.data;
}

export function QuickPracticeSession() {
  const router = useRouter();
  const [state, setState] = useState<SessionState>("loading");
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [question, setQuestion] = useState<QuickPracticeQuestionDto | null>(null);
  const [position, setPosition] = useState(0);
  const [selectedChoiceIndex, setSelectedChoiceIndex] = useState<number | null>(null);
  const [answer, setAnswer] = useState<QuickPracticeAnswerDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [activeAssessment, setActiveAssessment] = useState<ActiveAssessment | null>(null);
  const endedRef = useRef(false);
  const startingRef = useRef(false);
  const exitTimerRef = useRef<number | null>(null);
  const questionTitleRef = useRef<HTMLHeadingElement>(null);
  const feedbackRef = useRef<HTMLElement>(null);
  const focusedPositionRef = useRef(0);

  const receiveAttempt = useCallback((value: unknown) => {
    const parsed = quickPracticeAttemptPayloadSchema.safeParse(value);
    if (!parsed.success) throw new Error("Quick Practice returned an invalid session.");
    if (parsed.data.kind === "unavailable") {
      setState("unavailable");
      return;
    }
    if (parsed.data.kind === "blocked") {
      setActiveAssessment(parsed.data.activeAssessment);
      setState("blocked");
      return;
    }
    if (parsed.data.kind === "ended") {
      endedRef.current = true;
      router.replace(`/practice/results?id=${encodeURIComponent(parsed.data.summary.attemptId)}`);
      return;
    }
    setAttemptId(parsed.data.attemptId);
    setPosition(parsed.data.position);
    setQuestion(parsed.data.question);
    setAnswer(parsed.data.answer);
    setSelectedChoiceIndex(parsed.data.answer?.selectedChoiceIndex ?? null);
    setState(parsed.data.kind);
    setError("");
  }, [router]);

  useEffect(() => {
    if (startingRef.current) return;
    startingRef.current = true;
    void sendAction({ action: "start" })
      .then(receiveAttempt)
      .catch((requestError: unknown) => {
        setError(requestError instanceof Error ? requestError.message : "Quick Practice could not start.");
        setState("failed");
      });
  }, [receiveAttempt]);

  useEffect(() => {
    if (state === "answered") {
      focusSessionContent(feedbackRef.current);
      return;
    }
    if (state === "active" && position > 0 && position !== focusedPositionRef.current) {
      focusedPositionRef.current = position;
      focusSessionContent(questionTitleRef.current);
    }
  }, [position, state]);

  useEffect(() => {
    if (!attemptId || endedRef.current) return;
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    const endOnPageExit = () => {
      if (endedRef.current) return;
      void sendAction({ action: "end", attemptId }, true).catch(() => {});
    };
    window.addEventListener("pagehide", endOnPageExit);
    return () => {
      window.removeEventListener("pagehide", endOnPageExit);
      // Covers App Router navigation (which does not trigger pagehide).
      // Deferring one task lets React Strict Mode's development remount cancel it.
      if (!endedRef.current) {
        exitTimerRef.current = window.setTimeout(() => {
          exitTimerRef.current = null;
          void sendAction({ action: "end", attemptId }, true).catch(() => {});
        }, 0);
      }
    };
  }, [attemptId]);

  async function submitAnswer() {
    if (!attemptId || !question || selectedChoiceIndex === null || busy || state !== "active") return;
    setBusy(true);
    setError("");
    try {
      const value = await sendAction({
        action: "answer", attemptId, position, selectedChoiceIndex,
      });
      receiveAttempt(value);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your answer was not saved. Retry it.");
    } finally {
      setBusy(false);
    }
  }

  async function nextQuestion() {
    if (!attemptId || state !== "answered" || busy) return;
    setBusy(true);
    setError("");
    try {
      const value = await sendAction({ action: "next", attemptId });
      receiveAttempt(value);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The next question could not load.");
    } finally {
      setBusy(false);
    }
  }

  async function endAndReview() {
    if (!attemptId || busy || endedRef.current) return;
    setBusy(true);
    setError("");
    try {
      await sendAction({ action: "end", attemptId });
      endedRef.current = true;
      router.push(`/practice/results?id=${encodeURIComponent(attemptId)}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Your session could not be ended. Try again.");
    } finally {
      setBusy(false);
    }
  }

  if (state === "loading") {
    return <div className={"page-stack " + styles.practicePage + " " + styles.sessionPage} aria-busy="true">
      <p className="page-eyebrow">PRACTICE · QUICK PRACTICE</p>
      <h1 className="page-title">Quick Practice</h1>
      <p className="glass-muted" role="status">Preparing a saved session…</p>
    </div>;
  }
  if (state === "unavailable") {
    return <div className={"page-stack " + styles.practicePage + " " + styles.sessionPage}>
      <p className="page-eyebrow">PRACTICE · QUICK PRACTICE</p>
      <h1 className="page-title">Quick Practice unavailable</h1>
      <section className={"practice-unavailable " + styles.statusPanel} role="alert">
        <p>There are no eligible published questions for the selected local source.</p>
      </section>
      <Link href="/practice" className={styles.resultLink}>← Back to Practice</Link>
    </div>;
  }
  if (state === "blocked" && activeAssessment) {
    return <div className={"page-stack " + styles.practicePage + " " + styles.sessionPage}>
      <p className="page-eyebrow">PRACTICE · QUICK PRACTICE</p>
      <h1 className="page-title">Another assessment is in progress</h1>
      <section className={"practice-unavailable " + styles.statusPanel} role="alert">
        <p>Finish or explicitly end your current assessment before starting Quick Practice.</p>
        <Link className={"button button-secondary " + styles.action} href={activeAssessmentHref(activeAssessment)}>Resume current assessment</Link>
      </section>
      <Link href="/practice" className={styles.resultLink}>← Back to Practice</Link>
    </div>;
  }
  if (state === "failed" || !question || !attemptId) {
    return <div className={"page-stack " + styles.practicePage + " " + styles.sessionPage}>
      <p className="page-eyebrow">PRACTICE · QUICK PRACTICE</p>
      <h1 className="page-title">Quick Practice unavailable</h1>
      <section className={"practice-unavailable " + styles.statusPanel} role="alert">
        <p>{error || "The saved session could not be loaded."}</p>
      </section>
      <Link href="/practice" className={styles.resultLink}>← Back to Practice</Link>
    </div>;
  }

  const answered = state === "answered" && answer !== null;
  return <div className={"page-stack quick-session-stack " + styles.practicePage + " " + styles.sessionPage} aria-busy={busy}>
    <div className={"session-topline " + styles.sessionTopline}>
      <span>QUICK PRACTICE</span>
      <button className={styles.sessionExit} type="button" onClick={() => void endAndReview()} disabled={busy}>End and review</button>
    </div>
    <p className={"practice-unsaved-notice " + styles.unsavedNotice}>Each answer is saved before feedback appears. Leaving this page ends the session.</p>
    <div className={"progress-line " + styles.progressLine} aria-label={"Question " + position + ", open-ended session"}>
      <span>Question {position}</span><span>Open-ended session</span>
    </div>
    <article className={"question-panel " + styles.questionPanel}>
      <div className={"question-meta " + styles.questionMeta} aria-label="Question details">
        {question.contentCategory && <span>{question.contentCategory}</span>}
        {question.topic && <span>{question.topic}</span>}
        {question.difficulty && <span>{question.difficulty}</span>}
      </div>
      <h1 ref={questionTitleRef} tabIndex={-1} className={"question-title " + styles.questionTitle}>{question.question}</h1>
      <fieldset className={"answer-list " + styles.answerList} disabled={answered || busy}>
        <legend className="sr-only">Choose one answer</legend>
        {question.choices.map((choice, choiceIndex) => {
          const isCorrect = answered && answer.correctChoiceIndex === choiceIndex;
          const isWrongPick = answered && answer.selectedChoiceIndex === choiceIndex && !answer.isCorrect;
          const optionClasses = [
            "answer-option",
            styles.option,
            selectedChoiceIndex === choiceIndex ? styles.optionSelected : "",
            isCorrect ? styles.optionCorrect : "",
            isWrongPick ? styles.optionWrong : "",
          ].filter(Boolean).join(" ");
          return <label className={optionClasses} key={position + "-" + choiceIndex}>
            <input type="radio" name={"answer-" + position} value={choiceIndex} checked={selectedChoiceIndex === choiceIndex} onChange={() => setSelectedChoiceIndex(choiceIndex)} />
            <span className={styles.answerLetter}>{String.fromCharCode(65 + choiceIndex)}</span>
            <span>{choice}</span>
            {isCorrect && <span className={styles.answerStatus}>✓ Correct answer</span>}
            {isWrongPick && <span className={styles.answerStatus}>Your answer</span>}
          </label>;
        })}
      </fieldset>
      {error && <p role="alert" className={"practice-error " + styles.error}>{error}</p>}
      {!answered ? (
        <div className={"question-actions " + styles.questionActions}>
          <span className="helper-copy">{selectedChoiceIndex === null ? "Select one answer to continue." : "Your choice is ready to save."}</span>
          <button className={"button button-primary " + styles.action} type="button" disabled={selectedChoiceIndex === null || busy} onClick={() => void submitAnswer()}>
            {busy ? "Saving…" : "Check answer"}<span aria-hidden="true">→</span>
          </button>
        </div>
      ) : (
        <>
          <section
            ref={feedbackRef}
            tabIndex={-1}
            className={"feedback-box " + styles.feedback + " " + (answer.isCorrect ? styles.feedbackGood : styles.feedbackNeedsWork)}
            role="status"
            aria-live="polite"
            aria-label={answer.isCorrect ? "Correct answer feedback" : "Incorrect answer feedback"}
          >
            <div className={"feedback-heading " + styles.feedbackHeading}>
              <span className={styles.feedbackSymbol} aria-hidden="true">{answer.isCorrect ? "✓" : "!"}</span>
              <strong>{answer.isCorrect ? "Correct" : "Incorrect"}</strong>
            </div>
            <p className="quick-correct-answer"><strong>Correct answer:</strong> {question.choices[answer.correctChoiceIndex]}</p>
            {answer.selectedOptionExplanation && <p className="quick-option-explanation"><strong>Why your choice was incorrect:</strong> {answer.selectedOptionExplanation}</p>}
            <h2>Explanation</h2><p>{answer.explanation}</p>
          </section>
          <div className={"question-actions " + styles.questionActions}>
            <span className="helper-copy">Your response is saved.</span>
            <button className={"button button-primary " + styles.action} type="button" disabled={busy} onClick={() => void nextQuestion()}>
              {busy ? "Loading…" : "Next question"}<span aria-hidden="true">→</span>
            </button>
          </div>
        </>
      )}
    </article>
  </div>;
}
