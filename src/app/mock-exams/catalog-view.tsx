import Link from "next/link";
import { StartMockExamButton } from "./start-button";

type CatalogOverview = {
  itemCount: number;
  scoredCount: number;
  durationSeconds: number;
  activeAttemptId: string | null;
  effectiveDate: string;
  serverNow: string;
};

export function MockExamCatalogView({ overview, canResumeOrStart, hasReviewAccess }: {
  overview: CatalogOverview;
  canResumeOrStart: boolean;
  hasReviewAccess: boolean;
}) {
  return (
    <div className="page-stack mock-exam-stack">
      <p className="page-eyebrow">FULL-LENGTH PRACTICE</p>
      <h1 className="page-title">Mock Exams</h1>
      <p className="page-subtitle">A focused, timed exam experience with review after submission.</p>
      {hasReviewAccess && <Link className="mock-exam-back" href="/mock-exams/review">Open restricted Mock Exam 1 review <span aria-hidden="true">→</span></Link>}

      <article className="mock-exam-card" aria-labelledby="mock-exam-one-title">
        <div className="mock-exam-card-head">
          <div><p className="panel-kicker">MOCK EXAM 01</p><h2 id="mock-exam-one-title">Radiography Mock Exam 1</h2></div>
          <span className={`mock-exam-status${canResumeOrStart ? " mock-exam-status-ready" : ""}`}><span aria-hidden="true" />{overview.activeAttemptId ? "Attempt in progress" : canResumeOrStart ? "Available" : "Not available yet"}</span>
        </div>
        <p className="mock-exam-description">A fixed {overview.itemCount}-item exam with original question and option order. It includes {overview.scoredCount} scored items and {overview.itemCount - overview.scoredCount} unscored pilot items.</p>
        <dl className="mock-exam-facts">
          <div><dt>Time limit</dt><dd>{Math.floor(overview.durationSeconds / 60)} minutes</dd></div>
          <div><dt>Breaks</dt><dd>No pause once started</dd></div>
          <div><dt>Responses</dt><dd>Single choice, select-N, and ordered response</dd></div>
        </dl>
        {!canResumeOrStart ? <div className="mock-exam-notice" role="status">
          <strong>This exam is being prepared.</strong>
          <span>The answer key and explanations must pass a complete source reconciliation before an exam revision can be published. No attempt can be started until then.</span>
        </div> : <StartMockExamButton activeAttemptId={overview.activeAttemptId} />}
        <p className="mock-exam-target"><strong>Target specification:</strong> ARRT Radiography, effective {new Date(`${overview.effectiveDate}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}. {new Date(overview.serverNow).getTime() < new Date(`${overview.effectiveDate}T00:00:00Z`).getTime() && "Candidates testing before that date should note that this mock exam targets the upcoming specification."}</p>
        <p className="mock-exam-disclaimer">Independent study material. Not affiliated with or endorsed by ARRT. The stated blueprint allocation does not establish item-level coverage, question accuracy, equivalent difficulty, or official score equivalence.</p>
      </article>
      <Link className="mock-exam-back" href="/practice">Explore Quick Practice <span aria-hidden="true">→</span></Link>
    </div>
  );
}
