"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { EXAM_ALLOCATIONS } from "@/lib/mock-exams/constants";

type ReviewItem = {
  number: number; stem: string; options: { id: string; text: string }[];
  responseType: "single" | "multi" | "ordered"; selectionCount: number | null;
  taxonomy: string; pilot: boolean; correctResponse: string[];
  explanation: string; response: string | string[] | null; correct: boolean | null;
};
type ReviewResult = {
  status: "submitted" | "timed_out"; finalizedAt: string;
  result: { correct: number; incorrect: number; unanswered: number; invalidOrIncomplete: number; scoredTotal: 200; percentage: number; timeUsedSeconds: number };
  items: ReviewItem[];
};
type Filter = "all" | "missed" | "unanswered" | "pilots";

function formatDuration(seconds: number) {
  const m = Math.floor(seconds / 60);
  return `${Math.floor(m / 60)} hr ${String(m % 60).padStart(2, "0")} min`;
}

function selectedIds(response: ReviewItem["response"]): string[] {
  return response === null ? [] : Array.isArray(response) ? response : [response];
}

export function MockExamReview({ result }: { result: ReviewResult }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const pilots = result.items.filter((item) => item.pilot);
  const unanswered = result.items.filter((item) => item.response === null);
  const missed = result.items.filter((item) => !item.pilot && item.response !== null && item.correct !== true);
  const filtered = useMemo(() => result.items.filter((item) => {
    if (filter === "missed") return !item.pilot && item.response !== null && item.correct !== true;
    if (filter === "unanswered") return item.response === null;
    if (filter === "pilots") return item.pilot;
    return true;
  }), [filter, result.items]);
  const current = filtered[Math.min(index, Math.max(0, filtered.length - 1))];
  useEffect(() => { headingRef.current?.focus(); }, [filter, index]);

  function chooseFilter(next: Filter) { setFilter(next); setIndex(0); }
  const correctResponseIds = current ? current.correctResponse : [];
  const selected = current ? selectedIds(current.response) : [];
  const taxonomyRows = Object.entries(EXAM_ALLOCATIONS).map(([taxonomy, total]) => ({
    taxonomy,
    correct: result.items.filter((item) => !item.pilot && item.taxonomy === taxonomy && item.correct === true).length,
    total,
  }));

  return <div className="page-stack mock-results-stack">
    <p className="page-eyebrow">MOCK EXAM 01 · FINAL RESULT</p>
    <h1 className="page-title">Exam results</h1>
    <p className="page-subtitle">{result.status === "timed_out" ? "Time expired. Your saved responses were finalized." : "Your submitted attempt is finalized."} Review all 230 questions using the exact revision you attempted.</p>

    <section className="mock-results-score" aria-label="Scored result">
      <div><span>Raw scored percentage</span><strong>{result.result.percentage.toFixed(2)}%</strong></div>
      <div className="mock-results-counts"><span><strong>{result.result.correct}</strong> correct</span><span><strong>{result.result.incorrect}</strong> incorrect</span><span><strong>{result.result.unanswered}</strong> unanswered</span></div>
      <div><span>Scored items</span><strong>{result.result.correct} / {result.result.scoredTotal}</strong></div>
      <div><span>Time used</span><strong>{formatDuration(result.result.timeUsedSeconds)}</strong></div>
    </section>
    <p className="mock-result-definition">Incomplete or invalid submitted responses receive zero credit and are included in “incorrect” above. {result.result.invalidOrIncomplete} scored responses were incomplete or invalid. Unanswered counts are separate; these counts reconcile to 200 scored items.</p>

    <section className="mock-taxonomy-panel" aria-labelledby="mock-taxonomy-title"><div className="mock-panel-heading"><div><p className="panel-kicker">SCORED ITEMS ONLY</p><h2 id="mock-taxonomy-title">Domain and subcategory counts</h2></div></div>
      <div className="mock-taxonomy-grid">{taxonomyRows.map((row) => <div className="mock-taxonomy-row" key={row.taxonomy}><span>{row.taxonomy.replace(" / ", " · ")}</span><strong>{row.correct} / {row.total}</strong></div>)}</div>
    </section>

    <section className="mock-review-panel" aria-labelledby="mock-review-title">
      <div className="mock-review-heading"><div><p className="panel-kicker">ANSWER REVIEW</p><h2 id="mock-review-title">Review questions</h2><p>Correct answers and supplied explanations are shown after finalization.</p></div><span className="mock-review-total">{result.items.length} total items</span></div>
      <div className="mock-review-filters" role="group" aria-label="Filter questions">
        <button type="button" aria-pressed={filter === "all"} onClick={() => chooseFilter("all")}>All <span>{result.items.length}</span></button>
        <button type="button" aria-pressed={filter === "missed"} onClick={() => chooseFilter("missed")}>Missed scored <span>{missed.length}</span></button>
        <button type="button" aria-pressed={filter === "unanswered"} onClick={() => chooseFilter("unanswered")}>Unanswered <span>{unanswered.length}</span></button>
        <button type="button" aria-pressed={filter === "pilots"} onClick={() => chooseFilter("pilots")}>Unscored pilots <span>{pilots.length}</span></button>
      </div>
      {current ? <article className="mock-review-question">
        <div className="mock-review-qmeta"><span>Question {current.number} · {index + 1} of {filtered.length}</span><span className={current.pilot ? "mock-pilot-tag" : current.correct ? "mock-review-right" : current.response === null ? "mock-review-unanswered" : "mock-review-wrong"}>{current.pilot ? "Unscored pilot" : current.response === null ? "Unanswered" : current.correct ? "Correct" : "Incorrect"}</span></div>
        <h3 ref={headingRef} tabIndex={-1} className="mock-review-stem">{current.stem}</h3>
        <p className="mock-review-type">{current.responseType === "multi" ? `Select ${current.selectionCount}` : current.responseType === "ordered" ? "Ordered response" : "Single choice"} · {current.taxonomy.replace(" / ", " · ")}</p>
        {current.responseType === "ordered" && <p className="mock-order-answer"><strong>Your order:</strong> {selected.map((id) => current.options.find((option) => option.id === id)?.text ?? "Unavailable").join(" → ") || "No response"}<br /><strong>Correct order:</strong> {correctResponseIds.map((id) => current.options.find((option) => option.id === id)?.text ?? "Unavailable").join(" → ")}</p>}
        <ul className="mock-review-options">{current.options.map((option, optionIndex) => {
          const isCorrect = correctResponseIds.includes(option.id);
          const wasSelected = selected.includes(option.id);
          return <li key={option.id} className={`${isCorrect ? "is-key" : ""}${wasSelected && !isCorrect ? " is-wrong-choice" : ""}`}><span className="mock-review-option-mark">{String.fromCharCode(65 + optionIndex)}</span><span>{option.text}</span><span className="mock-review-option-status">{isCorrect ? "Correct answer" : wasSelected ? "Your answer" : ""}</span></li>;
        })}</ul>
        <div className="mock-review-explanation"><h4>Explanation</h4><p>{current.explanation}</p></div>
        <div className="mock-review-controls"><button className="button button-secondary" type="button" onClick={() => setIndex((value) => Math.max(0, value - 1))} disabled={index === 0}>Previous</button><button className="button button-primary" type="button" onClick={() => setIndex((value) => Math.min(filtered.length - 1, value + 1))} disabled={index >= filtered.length - 1}>Next</button></div>
      </article> : <p className="mock-review-empty">There are no questions in this filter.</p>}
    </section>
  </div>;
}
