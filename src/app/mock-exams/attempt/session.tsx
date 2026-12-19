"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ActiveExamPayload, ActiveExamItem } from "@/lib/mock-exams/model";

type ResponseValue = string | string[] | null;
type SaveState = "saved" | "saving" | "failed" | "conflict" | "offline" | "reconnecting";

async function post(action: object) {
  const response = await fetch("/api/mock-exams/attempt", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(action),
  });
  const body = await response.json() as { data?: unknown; error?: string };
  if (!response.ok) throw new Error(body.error ?? "Request failed.");
  return body.data;
}

function formatClock(total: number) {
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function responseIsAnswered(item: ActiveExamItem, response: ResponseValue | undefined) {
  if (response === undefined || response === null) return false;
  if (item.responseType === "single") return typeof response === "string";
  if (!Array.isArray(response)) return false;
  if (item.responseType === "multi") return response.length === item.selectionCount && new Set(response).size === response.length;
  return response.length === item.options.length && new Set(response).size === response.length;
}

function responseIsPartial(item: ActiveExamItem, response: ResponseValue | undefined) {
  if (!Array.isArray(response) || response.length === 0) return false;
  return !responseIsAnswered(item, response);
}

export function MockExamSession({ initial }: { initial: ActiveExamPayload }) {
  const router = useRouter();
  const [responses, setResponses] = useState<Record<string, ResponseValue>>(initial.responses);
  const [currentNumber, setCurrentNumber] = useState(initial.currentItem);
  const [flagged, setFlagged] = useState<number[]>(initial.flaggedItems);
  const [clockNow, setClockNow] = useState(Date.parse(initial.serverNow));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [saveError, setSaveError] = useState("");
  const [submitOpen, setSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [calcDisplay, setCalcDisplay] = useState("0");
  const [calcStored, setCalcStored] = useState<number | null>(null);
  const [calcOperator, setCalcOperator] = useState<string | null>(null);
  const [calcReset, setCalcReset] = useState(false);
  const questionHeadingRef = useRef<HTMLHeadingElement>(null);
  const focusNextQuestionRef = useRef(false);
  const submitDialogRef = useRef<HTMLDialogElement>(null);
  const revisionRef = useRef(initial.responseRevision);
  const responseRef = useRef(responses);
  const currentRef = useRef(currentNumber);
  const flaggedRef = useRef(flagged);
  const queueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const dirtyResponsesRef = useRef(new Map<number, number>());
  const saveGenerationRef = useRef(0);
  const conflictRef = useRef(false);
  const finalizingRef = useRef(false);

  const remaining = Math.max(0, Math.ceil((Date.parse(initial.deadlineAt) - clockNow) / 1000));
  const currentItem = initial.items[currentNumber - 1];
  const currentResponse = responses[String(currentNumber)] ?? null;
  const answeredCount = useMemo(() => initial.items.filter((item) => responseIsAnswered(item, responses[String(item.number)])).length, [initial.items, responses]);
  const unansweredCount = initial.items.length - answeredCount;

  useEffect(() => {
    const serverOffset = Date.parse(initial.serverNow) - Date.now();
    const tick = () => setClockNow(Date.now() + serverOffset);
    const timer = window.setInterval(tick, 1000);
    const onOnline = () => setSaveState((state) => state === "offline" ? "reconnecting" : state);
    const onOffline = () => setSaveState("offline");
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    document.addEventListener("visibilitychange", tick);
    const warnAboutUnsaved = (event: BeforeUnloadEvent) => {
      if (dirtyResponsesRef.current.size > 0 || conflictRef.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", warnAboutUnsaved);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("beforeunload", warnAboutUnsaved);
    };
  }, [initial.serverNow]);

  useEffect(() => {
    const dialog = submitDialogRef.current;
    if (!dialog) return;
    if (submitOpen && !dialog.open) dialog.showModal();
    if (!submitOpen && dialog.open) dialog.close();
  }, [submitOpen]);

  useEffect(() => {
    if (!focusNextQuestionRef.current) return;
    focusNextQuestionRef.current = false;
    const heading = questionHeadingRef.current;
    heading?.focus({ preventScroll: true });
    heading?.scrollIntoView?.({ block: "start", behavior: "instant" });
  }, [currentNumber]);

  const enqueueSave = useCallback((itemNumber: number, response: ResponseValue, nextCurrent: number, nextFlagged: number[]) => {
    const generation = ++saveGenerationRef.current;
    dirtyResponsesRef.current.set(itemNumber, generation);
    setSaveState((state) => state === "offline" ? state : "saving");
    const next = queueRef.current.then(async () => {
      if (conflictRef.current || !navigator.onLine) {
        setSaveState(navigator.onLine ? "conflict" : "offline");
        setSaveError(navigator.onLine
          ? "A newer response was saved elsewhere. Reload this attempt to continue."
          : "Your response has not reached the server. Reconnect, then retry the save.");
        return false;
      }
      try {
        const data = await post({ action: "save", attemptId: initial.attemptId, itemNumber, response, expectedRevision: revisionRef.current, currentItem: nextCurrent, flaggedItems: nextFlagged }) as { kind?: string; responseRevision?: number };
        if (data?.kind === "finalized") {
          finalizingRef.current = true;
          router.replace(`/mock-exams/results?id=${encodeURIComponent(initial.attemptId)}`);
          return false;
        }
        if (data?.kind === "conflict") {
          conflictRef.current = true;
          setSaveState("conflict");
          setSaveError("A newer response was saved in another tab or device. Reload this attempt to continue from the latest saved version.");
          return false;
        }
        if (data?.kind !== "saved" || typeof data.responseRevision !== "number") throw new Error("Save acknowledgement missing.");
        revisionRef.current = data.responseRevision;
        if (dirtyResponsesRef.current.get(itemNumber) === generation) {
          dirtyResponsesRef.current.delete(itemNumber);
        }
        if (dirtyResponsesRef.current.size === 0) {
          setSaveState("saved");
          setSaveError("");
        } else {
          setSaveState("saving");
          setSaveError("");
        }
        return true;
      } catch (error) {
        setSaveState(navigator.onLine ? "failed" : "offline");
        setSaveError(error instanceof Error ? error.message : "The response is still only on this screen.");
        return false;
      }
    });
    queueRef.current = next;
    return next;
  }, [initial.attemptId, router]);

  function retryUnsavedResponses() {
    for (const itemNumber of dirtyResponsesRef.current.keys()) {
      void enqueueSave(itemNumber, responseRef.current[String(itemNumber)] ?? null, currentRef.current, flaggedRef.current);
    }
  }

  const setResponse = useCallback((number: number, nextResponse: ResponseValue) => {
    const next = { ...responseRef.current, [String(number)]: nextResponse };
    responseRef.current = next;
    setResponses(next);
    void enqueueSave(number, nextResponse, currentRef.current, flaggedRef.current);
  }, [enqueueSave]);

  function goTo(number: number) {
    const bounded = Math.min(initial.items.length, Math.max(1, number));
    focusNextQuestionRef.current = bounded !== currentRef.current;
    currentRef.current = bounded;
    setCurrentNumber(bounded);
    void enqueueSave(bounded, responseRef.current[String(bounded)] ?? null, bounded, flaggedRef.current);
  }

  function toggleFlag() {
    const next = flaggedRef.current.includes(currentNumber)
      ? flaggedRef.current.filter((number) => number !== currentNumber)
      : [...flaggedRef.current, currentNumber].sort((a, b) => a - b);
    flaggedRef.current = next;
    setFlagged(next);
    void enqueueSave(currentNumber, responseRef.current[String(currentNumber)] ?? null, currentNumber, next);
  }

  async function submitAttempt(fromTimeout = false) {
    if (finalizingRef.current || submitting) return;
    finalizingRef.current = true;
    setSubmitting(true);
    setSubmitError("");
    if (!fromTimeout) {
      const queueOk = await queueRef.current;
      if (!queueOk || !navigator.onLine || dirtyResponsesRef.current.size > 0) {
        finalizingRef.current = false;
        setSubmitting(false);
        setSubmitOpen(false);
        setSubmitError("Your latest answer has not been acknowledged by the server. Retry saving before submitting.");
        return;
      }
    } else if (dirtyResponsesRef.current.size > 0) {
      setSubmitError("Time ended before every change was acknowledged. Only responses saved by the server before the deadline are included.");
    }
    try {
      await post({ action: "submit", attemptId: initial.attemptId });
      router.replace(`/mock-exams/results?id=${encodeURIComponent(initial.attemptId)}`);
    } catch (error) {
      finalizingRef.current = false;
      setSubmitting(false);
      setSubmitError(error instanceof Error ? error.message : "Your attempt could not be finalized.");
    }
  }

  useEffect(() => {
    if (remaining === 0 && !finalizingRef.current) void submitAttempt(true);
    // The stored deadline is authoritative; interval frequency only refreshes the display.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [remaining]);

  function calculatorInput(value: string) {
    if (/^\d$/.test(value)) {
      setCalcDisplay((display) => calcReset || display === "0" ? value : `${display}${value}`.slice(0, 12));
      setCalcReset(false);
    } else if (["+", "−", "×", "÷"].includes(value)) {
      setCalcStored(Number(calcDisplay)); setCalcOperator(value); setCalcReset(true);
    } else if (value === "C") {
      setCalcDisplay("0"); setCalcStored(null); setCalcOperator(null); setCalcReset(false);
    } else if (value === "=") {
      if (calcStored === null || !calcOperator) return;
      const right = Number(calcDisplay);
      const answer = calcOperator === "+" ? calcStored + right : calcOperator === "−" ? calcStored - right : calcOperator === "×" ? calcStored * right : right === 0 ? NaN : calcStored / right;
      setCalcDisplay(Number.isFinite(answer) ? String(Number(answer.toPrecision(10))) : "Error");
      setCalcStored(null); setCalcOperator(null); setCalcReset(true);
    }
  }

  return <div className="mock-session">
    <header className="mock-session-header">
      <div><p className="page-eyebrow">MOCK EXAM 01 · TIMED ATTEMPT</p><h1>Radiography Mock Exam 1</h1></div>
      <div className="mock-session-tools"><span className="mock-timer-label">{remaining === 0 ? submitting ? "Finalizing saved responses" : "Time ended" : "Time remaining"}</span><strong className="mock-timer" aria-live="off">{formatClock(remaining)}</strong><button className="button button-secondary" type="button" onClick={() => setCalculatorOpen((open) => !open)} aria-expanded={calculatorOpen}>Calculator</button></div>
      {calculatorOpen && <section className="mock-calculator" aria-label="Basic calculator"><div className="mock-calculator-display" aria-live="off">{calcDisplay}</div><div className="mock-calculator-keys">{["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "C", "0", "=", "+"].map((key) => <button type="button" key={key} onClick={() => calculatorInput(key)}>{key}</button>)}</div></section>}
    </header>
    <div className="mock-session-progress" aria-label={`${answeredCount} of ${initial.items.length} answered`}><span style={{ width: `${answeredCount / initial.items.length * 100}%` }} /></div>
    <div className="mock-session-layout">
      <section className="mock-question-card" aria-labelledby="mock-question-title">
        <div className="mock-question-topline"><span>Question {currentNumber} of {initial.items.length}</span><span>{responseIsAnswered(currentItem, currentResponse) ? "Answered" : Array.isArray(currentResponse) && currentResponse.length ? "Partially answered" : "Unanswered"}</span></div>
        <p className="mock-response-hint">{currentItem.responseType === "multi" ? `Select ${currentItem.selectionCount} options. You can move on with a partial response and return later.` : currentItem.responseType === "ordered" ? "Select each option, then use the move controls to set the order." : "Select one answer."}</p>
        <h2 ref={questionHeadingRef} tabIndex={-1} id="mock-question-title" className="mock-question-stem">{currentItem.stem}</h2>
        {currentItem.responseType === "ordered" ? <ol className="mock-ordered-list" aria-label="Your ordered response">
          {(Array.isArray(currentResponse) ? currentResponse : []).map((optionId, index, sequence) => {
            const option = currentItem.options.find((entry) => entry.id === optionId);
            return <li key={optionId}><span>{option?.text ?? "Option unavailable"}</span><div><button type="button" className="mock-order-button" aria-label={`Move item ${index + 1} up`} disabled={index === 0} onClick={() => { const copy = sequence.slice(); [copy[index - 1], copy[index]] = [copy[index], copy[index - 1]]; setResponse(currentNumber, copy); }}>↑</button><button type="button" className="mock-order-button" aria-label={`Move item ${index + 1} down`} disabled={index === sequence.length - 1} onClick={() => { const copy = sequence.slice(); [copy[index + 1], copy[index]] = [copy[index], copy[index + 1]]; setResponse(currentNumber, copy); }}>↓</button><button type="button" className="mock-order-button" aria-label={`Remove ${option?.text ?? "option"}`} onClick={() => setResponse(currentNumber, sequence.filter((id) => id !== optionId))}>Remove</button></div></li>;
          })}
        </ol> : null}
        <fieldset className="mock-option-list" disabled={saveState === "conflict" || submitting || remaining === 0}>
          <legend className="sr-only">Answer choices</legend>
          {currentItem.options.map((option, index) => {
            const selected = currentItem.responseType === "single" ? currentResponse === option.id : Array.isArray(currentResponse) && currentResponse.includes(option.id);
            const sequence = Array.isArray(currentResponse) ? currentResponse : [];
            const disabled = currentItem.responseType === "ordered" && sequence.includes(option.id);
            return <label className={`mock-option${selected ? " mock-option-selected" : ""}`} key={option.id}>
              <input type={currentItem.responseType === "single" ? "radio" : "checkbox"} name={`question-${currentNumber}`} checked={selected} disabled={disabled} onChange={() => {
                if (currentItem.responseType === "single") setResponse(currentNumber, option.id);
                else if (currentItem.responseType === "multi") setResponse(currentNumber, selected ? sequence.filter((id) => id !== option.id) : [...sequence, option.id]);
                else setResponse(currentNumber, [...sequence, option.id]);
              }} />
              <span className="mock-option-mark" aria-hidden="true">{currentItem.responseType === "ordered" ? index + 1 : String.fromCharCode(65 + index)}</span>
              <span>{option.text}</span>
            </label>;
          })}
        </fieldset>
        {currentItem.responseType === "multi" && <p className="mock-selection-count">{Array.isArray(currentResponse) ? currentResponse.length : 0} of {currentItem.selectionCount} selected</p>}
        {currentItem.responseType === "ordered" && <p className="mock-selection-count">{Array.isArray(currentResponse) ? currentResponse.length : 0} of {currentItem.options.length} placed in order</p>}
        <div className="mock-question-actions"><button type="button" className={`button ${flagged.includes(currentNumber) ? "button-primary" : "button-secondary"}`} onClick={toggleFlag} aria-pressed={flagged.includes(currentNumber)} disabled={saveState === "conflict" || submitting || remaining === 0}>{flagged.includes(currentNumber) ? "Flagged for review" : "Flag for review"}</button><div><button className="button button-secondary" type="button" onClick={() => goTo(currentNumber - 1)} disabled={currentNumber === 1 || saveState === "conflict" || submitting || remaining === 0}>Previous</button><button className="button button-primary" type="button" onClick={() => goTo(currentNumber + 1)} disabled={currentNumber === initial.items.length || saveState === "conflict" || submitting || remaining === 0}>Next question</button></div></div>
      </section>

      <aside className="mock-session-side" aria-label="Attempt overview">
        <div className="mock-save-state" role="status" aria-live="polite"><span className={`mock-save-dot mock-save-${saveState}`} />{saveState === "saved" ? "All changes saved" : saveState === "saving" ? "Saving response…" : saveState === "offline" ? "Offline · changes are only on this screen" : saveState === "reconnecting" ? "Connection restored · retry the save" : saveState === "conflict" ? "Another version was saved" : "Save failed · changes are only on this screen"}</div>
        {saveError && <div className="mock-save-error" role="alert">{saveError}{(saveState === "failed" || saveState === "reconnecting") && <button type="button" className="mock-retry" onClick={retryUnsavedResponses}>Retry save</button>}{saveState === "conflict" && <button type="button" className="mock-retry" onClick={() => window.location.reload()}>Reload saved attempt</button>}</div>}
        <div className="mock-nav-heading"><div><h2>Question navigator</h2><p>{answeredCount} answered · {unansweredCount} unanswered · {flagged.length} flagged</p></div></div>
        <div className="mock-nav-legend"><span>Current</span><span>Answered</span><span>Flagged</span><span>Unanswered</span></div>
        <nav className="mock-question-nav" aria-label="Go to question">
          {initial.items.map((item) => {
            const done = responseIsAnswered(item, responses[String(item.number)]);
            const partial = responseIsPartial(item, responses[String(item.number)]);
            const isFlagged = flagged.includes(item.number);
            return <button type="button" key={item.number} onClick={() => goTo(item.number)} disabled={saveState === "conflict" || submitting || remaining === 0} className={`mock-nav-item${item.number === currentNumber ? " is-current" : ""}${done ? " is-answered" : ""}${isFlagged ? " is-flagged" : ""}${partial ? " is-partial" : ""}`} aria-current={item.number === currentNumber ? "step" : undefined} aria-label={`Question ${item.number}, ${done ? "answered" : partial ? "partially answered" : "unanswered"}${isFlagged ? ", flagged for review" : ""}`}>
              <span>{item.number}</span><small aria-hidden="true">{isFlagged ? "F" : done ? "✓" : partial ? "…" : "—"}</small>
            </button>;
          })}
        </nav>
        <div className="mock-submit-area"><p>Review flagged and unanswered items before you submit.</p>{!submitOpen && submitError && <p className="mock-submit-error" role="alert">{submitError}</p>}{remaining === 0 && submitError && <button type="button" className="mock-retry" onClick={() => void submitAttempt(true)}>Retry finalization</button>}<button type="button" className="button button-primary" onClick={() => setSubmitOpen(true)} disabled={submitting || saveState === "saving" || remaining === 0}>Review and submit</button></div>
      </aside>
    </div>

    <dialog ref={submitDialogRef} className="mock-submit-dialog" aria-labelledby="mock-submit-title" aria-describedby="mock-submit-copy" onCancel={(event) => { event.preventDefault(); if (!submitting) setSubmitOpen(false); }}>
      <h2 id="mock-submit-title">Review before submitting</h2><p id="mock-submit-copy">You have {unansweredCount} unanswered items and {flagged.length} flagged for review. Submission ends this attempt and cannot be undone.</p>
      {submitOpen && submitError && <p className="mock-submit-error" role="alert">{submitError}</p>}
      <div><button type="button" className="button button-secondary" autoFocus onClick={() => setSubmitOpen(false)} disabled={submitting}>Return to exam</button><button type="button" className="button button-primary" onClick={() => void submitAttempt()} disabled={submitting}>{submitting ? "Submitting…" : "Submit attempt"}</button></div>
    </dialog>
  </div>;
}
