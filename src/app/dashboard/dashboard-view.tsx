import Link from "next/link";
import { CurrentSessionSummary } from "./current-session-summary";
import type { QuickPracticeStats } from "@/lib/practice/quick-practice-protocol";
import type { examDateState } from "@/lib/profile/exam-date-state";
import Image from "next/image";
import { ArrowMark } from "../learner-shell";

export type DashboardProfile = {
  firstName: string;
  lastName: string;
  activeModality: string;
  expectedExamDate: string | null;
  accountSetupCompletedAt: string | null;
};

export function DashboardView({
  profile,
  stats,
  exam,
}: {
  profile: DashboardProfile;
  stats: QuickPracticeStats | null;
  exam: ReturnType<typeof examDateState>;
}) {
  const visibleStats = profile.accountSetupCompletedAt ? stats : null;

  const accuracyPct =
    visibleStats && visibleStats.answered > 0
      ? Math.round((visibleStats.correct / visibleStats.answered) * 100)
      : null;

  const periodText = "All saved history";

  const countCards = [
    {
      id: "answered",
      label: "Questions answered",
      period: visibleStats ? periodText : profile.accountSetupCompletedAt ? "History unavailable" : "After setup",
      value: visibleStats ? String(visibleStats.answered) : "—",
      detail: visibleStats ? "Quick Practice saved total" : profile.accountSetupCompletedAt ? "Saved history unavailable" : "Available after setup",
    },
    {
      id: "sessions",
      label: "Practice sessions",
      period: visibleStats ? periodText : profile.accountSetupCompletedAt ? "History unavailable" : "After setup",
      value: visibleStats ? String(visibleStats.sessions) : "—",
      detail: visibleStats ? "Completed Quick Practice" : profile.accountSetupCompletedAt ? "Saved history unavailable" : "Available after setup",
    },
  ];

  return (
    <div className="page-stack dashboard-stack dashboard-page page-enter">
      {!profile.accountSetupCompletedAt && (
        <p className="profile-reminder">
          Your profile setup is still in progress.{" "}
          <Link prefetch={false} href="/profile/setup">Complete setup</Link> when you’re ready.
        </p>
      )}

      <header className="dashboard-open-header">
        <div className="welcome-kicker">
          <span>STUDY STATION</span>
          <span className="kicker-divider" aria-hidden="true">/</span>
          <span>{profile.activeModality.toUpperCase()}</span>
        </div>
        <div className="dashboard-open-title-row">
          <h1 id="dashboard-heading" className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{profile.firstName}</strong>.
          </p>
        </div>
      </header>

      <section className="hero-row" aria-label="Quick practice actions and exam milestone">
        <section className="quick-practice-card panel" aria-labelledby="quick-practice-heading">
          <div className="quick-practice-copy">
            <p className="panel-kicker">QUICK PRACTICE</p>
            <h2 id="quick-practice-heading">Focused study set</h2>
            <p className="quick-practice-desc">
              Jump straight into a focused practice set, then review what you missed.
            </p>
          </div>
          <div className="hero-cta-row">
            <Link prefetch={false} href="/practice" className="button button-primary">
              Start Quick Practice <ArrowMark />
            </Link>
            <Link prefetch={false} href="/practice/results" className="text-link">
              Review saved results <ArrowMark />
            </Link>
          </div>
        </section>

        <section className="exam-countdown panel" aria-labelledby="exam-date-heading">
          <div className="countdown-topline">
            <span className="countdown-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
              </svg>
            </span>
            <h2 id="exam-date-heading">
              {exam.kind === "missing" ? "Add your exam date" : "Expected exam date"}
            </h2>
            <span className="countdown-live">
              {exam.kind === "future"
                ? "LIVE COUNTDOWN"
                : exam.kind === "today"
                  ? "EXAM DAY"
                  : exam.kind === "past"
                    ? "PAST DATE"
                    : "TIMELINE"}
            </span>
          </div>

          {exam.kind === "missing" ? (
            <div className="countdown-missing countdown-lcd-well">
              <p>Add a date when you know it to see your countdown here.</p>
            </div>
          ) : (
            <div className="countdown-main countdown-lcd-well">
              <strong>
                {exam.kind === "future"
                  ? exam.daysRemaining
                  : exam.kind === "today"
                    ? 0
                    : "—"}
              </strong>
              <div>
                <b className="exam-countdown-status">
                  {exam.kind === "past"
                    ? "Date has passed · update if plans changed"
                    : exam.kind === "today"
                      ? "Your expected exam date is today"
                      : `${exam.daysRemaining} ${exam.daysRemaining === 1 ? "day" : "days"} to go`}
                </b>
                <span className="countdown-date-line">
                  <time dateTime={exam.date}>
                    {new Date(`${exam.date}T12:00:00`).toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </time>
                </span>
              </div>
            </div>
          )}

          <div className="countdown-footer">
            <span>
              {exam.kind === "missing"
                ? "Every focused session counts."
                : "Target registry milestone"}
            </span>
            <Link prefetch={false} className="exam-edit" href="/profile">
              {exam.kind === "missing" ? "Add date" : "Edit date"} <ArrowMark />
            </Link>
          </div>
        </section>
      </section>

      <div className="bento-workspace">
        <div className="bento-analytics-col">
          <CurrentSessionSummary
            stats={visibleStats}
            emptyState={profile.accountSetupCompletedAt ? "unavailable" : "setup-incomplete"}
          />
        </div>

        <div className="bento-right-col">
          <section className="stat-grid" aria-label="Quick Practice overview">
            {countCards.map((card) => (
              <article className="stat-card panel" key={card.label}>
                <div className="stat-card-header">
                  <div className="stat-label">{card.label}</div>
                  <div className="stat-period">{card.period}</div>
                </div>
                <div className="stat-value">{card.value}</div>
                <div className="stat-trend">
                  <span>{card.detail}</span>
                </div>
              </article>
            ))}

            <article className="stat-card stat-card-wide panel" aria-label="Quick Practice saved accuracy">
              <div className="accuracy-card-layout">
                <div className="accuracy-summary-col">
                  <div className="stat-card-header">
                    <div className="stat-label">Quick Practice accuracy</div>
                    <div className="stat-period">
                      {visibleStats ? `${periodText} (${visibleStats.sessions} sessions)` : "Since setup"}
                    </div>
                  </div>
                  <div className="stat-value">
                    {accuracyPct !== null ? `${accuracyPct}%` : "—"}
                  </div>
                  <div className={`stat-trend${accuracyPct !== null ? " trend-positive" : ""}`}>
                    <span>
                      {visibleStats && visibleStats.answered > 0
                        ? `${visibleStats.correct} of ${visibleStats.answered} correct`
                        : visibleStats ? "No saved answers yet" : profile.accountSetupCompletedAt ? "Saved history unavailable" : "Available after setup"}
                    </span>
                  </div>
                </div>

                <div className="accuracy-chart-well">
                  <p className="accuracy-chart-empty">
                    {profile.accountSetupCompletedAt
                      ? "Per-session accuracy history is not available on this dashboard."
                      : "Accuracy history available after profile setup."}
                  </p>
                </div>
              </div>
            </article>
          </section>

          <div className="dashboard-lower-grid">
            <section className="game-feature-card panel">
              <div className="feature-header-row">
                <div>
                  <p className="panel-kicker">VISUAL DRILL</p>
                  <h2>Meet the Hand</h2>
                </div>
                <div className="hand-preview-frame hand-lightbox-bezel" aria-hidden="true">
                  <Image unoptimized width={80} height={80}
                    src="/assets/dashboard/hand-xray.jpg"
                    alt=""
                    className="hand-preview-thumb"
                    referrerPolicy="no-referrer"
                  />
                </div>
              </div>
              <p>Review hand bones and joints in a fast visual format, or explore additional radiography drills.</p>
              <div className="study-routes-actions">
                <Link prefetch={false} href="/games/meet-the-hand" className="button button-secondary">
                  Explore the game <ArrowMark />
                </Link>
                <Link prefetch={false} href="/games" className="button button-secondary">
                  Browse All Games <ArrowMark />
                </Link>
              </div>
            </section>

            <section className="panel study-routes-card" aria-labelledby="study-modes-heading">
              <div className="panel-heading">
                <div>
                  <p className="panel-kicker">REGISTRY TESTING · ARRT RADIOGRAPHY</p>
                  <h2 id="study-modes-heading">Mock Exams</h2>
                </div>
              </div>
              <p className="study-routes-copy">
                Simulate full timed registry testing and review question rationales across core ARRT Radiography domains.
              </p>
              <div className="mock-exam-specs" aria-hidden="true">
                <span>Timed Simulation</span>
                <span className="spec-dot" />
                <span>Domain Rationales</span>
              </div>
              <div className="study-routes-actions">
                <Link prefetch={false} href="/mock-exams" className="button button-secondary">
                  Open Mock Exams <ArrowMark />
                </Link>
              </div>
            </section>
          </div>
        </div>
      </div>

      <footer className="dashboard-footer">
        <p className="honesty-note"><span aria-hidden="true">ⓘ</span> Quick Practice responses are saved to your account.</p>
        <div className="dashboard-account">
          <span>Account setup does not represent legal acceptance or authorization for future paid features.</span>
        </div>
      </footer>
    </div>
  );
}
