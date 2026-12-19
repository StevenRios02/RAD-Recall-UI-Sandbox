"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { countCorrect, type PracticeSession } from "@/lib/practice/diagnostic";
import { getSelectionForQuestion, type PracticeAnswerSelection } from "@/lib/practice/answer-selection";
import { getPracticeSessionSnapshot, getServerPracticeSessionSnapshot, savePracticeSession, subscribeToPracticeSession } from "@/lib/practice/session-store";

export function DiagnosticIntro() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function begin() {
    if (loading) return;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/practice/session", { method: "POST", cache: "no-store" });
      const body = await response.json() as PracticeSession | { error?: string };
      if (!response.ok || !("questions" in body)) {
        setError("error" in body && body.error ? body.error : "Quick Practice could not start. Please try again.");
        return;
      }
      savePracticeSession(body);
      router.push("/practice/session");
    } catch {
      setError("Quick Practice could not start. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return <div className="page-stack">
    <p className="page-eyebrow">PRACTICE · 10 QUESTIONS</p>
    <h1 className="page-title">Quick Practice</h1>
    <p className="page-subtitle">Work through ten questions from the reviewed text-only multiple-choice pool. Get feedback and an explanation after each answer.</p>
    <section className="panel intro-panel">
      <div className="intro-icon" aria-hidden="true">◎</div>
      <div>
        <h2>A focused practice set</h2>
        <p>Choose one answer at a time. Your answers and score stay in this browser session and aren’t saved to your account.</p>
        <p className="practice-source-note">Questions are selected from the local reviewed bank. Figure-dependent questions are excluded in this version.</p>
        {error && <p className="practice-error" role="alert">{error}</p>}
        <button className="button button-primary" onClick={begin} disabled={loading}>{loading ? "Preparing questions…" : "Start Quick Practice"}<span aria-hidden="true">→</span></button>
      </div>
      <div className="intro-count"><strong>10</strong><span>questions</span><i /><strong>4</strong><span>choices each</span></div>
    </section>
    <Link className="quiet-link" href="/dashboard">← Back to dashboard</Link>
  </div>;
}

export function DiagnosticSessionView() {
  const router = useRouter();
  const session = useSyncExternalStore(subscribeToPracticeSession, getPracticeSessionSnapshot, getServerPracticeSessionSnapshot);
  const [answerSelection, setAnswerSelection] = useState<PracticeAnswerSelection | null>(null);
  if (!session) return <section className="panel empty-panel"><span className="empty-icon">◷</span><h1>Start a Quick Practice session</h1><p>Your current session is unavailable. Start a new set to begin answering questions.</p><Link className="button button-primary" href="/practice">Start Quick Practice</Link></section>;
  const active = session;
  const index = active.currentIndex;
  const selection = getSelectionForQuestion(answerSelection, active.id, index);
  const question = active.questions[index];
  if (!question) return null;
  const submittedAnswer = active.answers[index];
  const submitted = submittedAnswer !== null;

  function submitAnswer() {
    if (selection === null || submitted) return;
    savePracticeSession({ ...active, answers: active.answers.map((answer, i) => i === index ? selection : answer) });
  }

  function nextQuestion() {
    if (!submitted) return;
    if (index === active.questions.length - 1) {
      savePracticeSession({ ...active, complete: true });
      router.push("/practice/results");
      return;
    }
    savePracticeSession({ ...active, currentIndex: index + 1 });
  }

  return <div className="page-stack">
    <div className="session-topline"><Link className="quiet-link" href="/dashboard">← Exit practice</Link><span>QUICK PRACTICE</span></div>
    <div className="progress-line"><span>Question {index + 1} of {active.questions.length}</span><span>{Math.round(((index + 1) / active.questions.length) * 100)}%</span></div>
    <div className="progress-track" role="progressbar" aria-valuenow={index + 1} aria-valuemin={1} aria-valuemax={active.questions.length} aria-label="Practice progress"><span style={{ width: `${((index + 1) / active.questions.length) * 100}%` }} /></div>
    <article className="question-panel">
      <div className="question-meta"><span>{question.contentCategory}</span>{question.subcategory && <span>{question.subcategory}</span>}{question.difficulty && <span>{question.difficulty}</span>}</div>
      <h1 className="question-title">{question.question}</h1>
      <fieldset className="answer-list" disabled={submitted}><legend className="sr-only">Choose one answer</legend>
        {question.choices.map((choice, choiceIndex) => {
          const correct = submitted && choiceIndex === question.correct;
          const wrongPick = submitted && submittedAnswer === choiceIndex && choiceIndex !== question.correct;
          return <label className={`answer-option${selection === choiceIndex ? " answer-selected" : ""}${correct ? " answer-correct" : ""}${wrongPick ? " answer-wrong" : ""}`} key={choiceIndex}>
            <input type="radio" name={`answer-${question.id}`} checked={submitted ? submittedAnswer === choiceIndex : selection === choiceIndex} onChange={() => setAnswerSelection({ sessionId: active.id, questionIndex: index, choiceIndex })} />
            <span className="answer-letter">{String.fromCharCode(65 + choiceIndex)}</span><span>{choice}</span>
            {correct && <span className="answer-status">✓ Correct answer</span>}{wrongPick && <span className="answer-status">Your answer</span>}
          </label>;
        })}
      </fieldset>
      {!submitted ? <div className="question-actions"><span className="helper-copy">Select one answer to continue.</span><button className="button button-primary" disabled={selection === null} onClick={submitAnswer}>Submit answer <span aria-hidden="true">→</span></button></div> : <>
        <section className={`feedback-box ${submittedAnswer === question.correct ? "feedback-good" : "feedback-needs-work"}`} aria-live="polite">
          <div className="feedback-heading"><span className="feedback-symbol" aria-hidden="true">{submittedAnswer === question.correct ? "✓" : "!"}</span><strong>{submittedAnswer === question.correct ? "Correct" : "Incorrect"}</strong></div>
          <h2>Why this is correct</h2><p>{question.explanation}</p>
        </section>
        <div className="question-actions"><span className="helper-copy">{index + 1 < active.questions.length ? "Your answer is recorded for this session." : "You’ve reached the end of Quick Practice."}</span><button className="button button-primary" onClick={nextQuestion}>{index + 1 === active.questions.length ? "See results" : "Next question"}<span aria-hidden="true">→</span></button></div>
      </>}
    </article>
    <p className="fine-print">Current session · Results aren’t saved yet.</p>
  </div>;
}

export function DiagnosticResults() {
  const session = useSyncExternalStore(subscribeToPracticeSession, getPracticeSessionSnapshot, getServerPracticeSessionSnapshot);
  if (!session) return <section className="panel empty-panel"><span className="empty-icon">◷</span><h1>No results to show</h1><p>Complete Quick Practice to see your session results.</p><Link className="button button-primary" href="/practice">Start Quick Practice</Link></section>;
  if (!session.complete) return <section className="panel empty-panel"><span className="empty-icon">◷</span><h1>Your practice session is in progress</h1><p>Finish the remaining questions to see your results.</p><Link className="button button-primary" href="/practice/session">Continue practice</Link></section>;
  const totalCorrect = countCorrect(session);
  const incorrect = session.questions.length - totalCorrect;
  const missed = session.questions.map((question, index) => ({ question, answer: session.answers[index] })).filter(({ question, answer }) => answer !== question.correct);
  const categories = [...new Set(session.questions.map((question) => question.contentCategory))];
  return <div className="page-stack">
    <p className="page-eyebrow">PRACTICE · SESSION SUMMARY</p><h1 className="page-title">Quick Practice results</h1>
    <p className="page-subtitle">This is a summary of your current session. Results aren’t saved yet.</p>
    <section className="results-hero"><div><span className="results-kicker">YOUR SESSION</span><p className="score-number">{totalCorrect}<span>/{session.questions.length}</span></p><p className="results-caption">correct answers</p><p className="results-count-detail">{totalCorrect} correct <span>·</span> {incorrect} incorrect</p></div><div className="results-message"><span className="results-spark" aria-hidden="true">✳</span><p>{incorrect === 0 ? "You answered every question correctly in this session." : `${incorrect} ${incorrect === 1 ? "question needs" : "questions need"} another look. Review the explanations below.`}</p></div><div className="score-ring" aria-label={`${totalCorrect} out of ${session.questions.length} correct`}><strong>{Math.round((totalCorrect / session.questions.length) * 100)}<small>%</small></strong></div></section>
    <div className="results-grid"><section className="panel breakdown-panel"><div className="panel-heading"><div><p className="panel-kicker">SESSION BREAKDOWN</p><h2>Correct by category</h2></div><span className="session-only-tag">SESSION ONLY</span></div>{categories.map((category) => {
      const questions = session.questions.map((question, index) => ({ question, answer: session.answers[index] })).filter((item) => item.question.contentCategory === category);
      const correct = questions.filter((item) => item.answer === item.question.correct).length;
      return <div className="breakdown-row" key={category}><div className="breakdown-label"><span>{category}</span><strong>{correct}<i> / {questions.length}</i></strong></div><div className="mini-track"><span style={{ width: `${(correct / questions.length) * 100}%` }} /></div></div>;
    })}</section><section className="attention-card"><span className="attention-icon" aria-hidden="true">↗</span><p className="panel-kicker">NEXT STEP</p><h2>Keep your momentum</h2><p>{incorrect > 0 ? `Review ${incorrect} missed ${incorrect === 1 ? "question" : "questions"} and their explanations, then start another set when you’re ready.` : "Continue with another Quick Practice set when you’re ready."}</p><Link href="/practice" className="attention-link">Practice again <span aria-hidden="true">→</span></Link></section></div>
    <section className="missed-panel"><div className="panel-heading"><div><p className="panel-kicker">CURRENT SESSION</p><h2>Missed questions <span>({missed.length})</span></h2></div></div>{missed.length === 0 ? <p className="missed-empty">No missed questions in this session.</p> : <ol className="missed-list">{missed.map(({ question, answer }, index) => <li key={question.id}><span className="missed-number">{String(index + 1).padStart(2, "0")}</span><div><p className="missed-category">{question.contentCategory}{question.subcategory ? ` · ${question.subcategory}` : ""}</p><h3>{question.question}</h3><p className="missed-answer">Your answer: {answer === null ? "Not answered" : question.choices[answer]}</p><p className="keyed-answer">Correct answer: {question.choices[question.correct]}</p><p className="missed-explanation">{question.explanation}</p></div></li>)}</ol>}</section>
    <div className="results-actions"><Link className="button button-primary" href="/practice">Restart Quick Practice <span aria-hidden="true">↻</span></Link><Link className="button button-secondary" href="/dashboard">Return to dashboard</Link></div>
    <p className="honesty-note"><span aria-hidden="true">ⓘ</span> Results aren’t saved yet.</p>
  </div>;
}
