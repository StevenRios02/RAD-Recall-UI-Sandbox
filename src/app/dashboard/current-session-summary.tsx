import { useId } from "react";
import Link from "next/link";
import type { QuickPracticeStats } from "@/lib/practice/quick-practice-protocol";

const RING_RADIUS = 58;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const CCW_FROM_TOP_TRANSFORM = "translate(160 0) scale(-1 1) rotate(-90 80 80)";

export function CurrentSessionSummary({
  stats,
  emptyState = "unavailable",
}: {
  stats: QuickPracticeStats | null;
  emptyState?: "unavailable" | "setup-incomplete";
}) {
  const maskRawId = useId();
  const maskId = `donut-sweep-mask-${maskRawId.replace(/:/g, "")}`;

  const answered = stats?.answered ?? 0;
  const correct = stats?.correct ?? 0;
  const incorrect = stats?.incorrect ?? 0;
  const ringTotal = Math.max(answered, correct + incorrect);

  const correctPct =
    answered > 0
      ? Math.min(100, Math.max(0, Math.round((correct / answered) * 100)))
      : 0;
  const incorrectPct =
    answered > 0
      ? incorrect === 0
        ? 0
        : Math.max(0, 100 - correctPct)
      : 0;

  const correctLength =
    ringTotal > 0 ? (correct / ringTotal) * RING_CIRCUMFERENCE : 0;
  const incorrectLength =
    ringTotal > 0 ? (incorrect / ringTotal) * RING_CIRCUMFERENCE : 0;
  const totalSweepLength = Math.min(
    RING_CIRCUMFERENCE,
    correctLength + incorrectLength,
  );
  const targetMaskOffset = Math.max(0, RING_CIRCUMFERENCE - totalSweepLength);

  const periodText = "All saved history";

  return (
    <section className="panel chart-panel session-card bento-analytics-card" aria-labelledby="current-session-heading">
      <div className="session-card-heading">
        <div>
          <p className="panel-kicker">STUDY ACTIVITY · {periodText.toUpperCase()}</p>
          <h2 id="current-session-heading">Saved practice history</h2>
        </div>
        {stats && (
          <span className="panel-kicker tabular-metric">
            {answered > 0 ? `${correctPct}% ACCURACY` : "NO RESPONSES YET"}
          </span>
        )}
      </div>
      {stats ? (
        <div className="donut-area">
          <div className="donut-dial-housing">
            <div className="donut-wrap">
              <svg
                className="donut-svg"
                viewBox="0 0 160 160"
                role="img"
                aria-label={`Quick Practice breakdown: ${correct} correct and ${incorrect} incorrect out of ${answered} answered`}
              >
                <defs>
                  <mask id={maskId}>
                    <rect x="0" y="0" width="160" height="160" fill="#000000" />
                    {totalSweepLength > 0 && (
                      <circle className="donut-sweep-mask"
                        cx="80"
                        cy="80"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="18"
                        strokeLinecap="butt"
                        strokeDasharray={RING_CIRCUMFERENCE}
                        strokeDashoffset={targetMaskOffset}
                        transform={CCW_FROM_TOP_TRANSFORM}
                      />
                    )}
                  </mask>
                </defs>
                <circle
                  className="donut-track-circle"
                  cx="80"
                  cy="80"
                  r={RING_RADIUS}
                  fill="none"
                  stroke="#18273a"
                  strokeWidth="16"
                />
                {ringTotal > 0 && totalSweepLength > 0 && (
                  <g mask={`url(#${maskId})`}>
                    {incorrectLength > 0 && (
                      <circle
                        className="donut-seg-incorrect"
                        cx="80"
                        cy="80"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="#ff667d"
                        strokeWidth="16"
                        strokeLinecap="butt"
                        strokeDasharray={`${incorrectLength + (correctLength > 0 ? 1 : 0)} ${RING_CIRCUMFERENCE}`}
                        strokeDashoffset={
                          correctLength > 0 ? -(correctLength - 1) : 0
                        }
                        transform={CCW_FROM_TOP_TRANSFORM}
                      />
                    )}
                    {correctLength > 0 && (
                      <circle
                        className="donut-seg-correct"
                        cx="80"
                        cy="80"
                        r={RING_RADIUS}
                        fill="none"
                        stroke="#39d98a"
                        strokeWidth="16"
                        strokeLinecap="butt"
                        strokeDasharray={`${correctLength} ${RING_CIRCUMFERENCE}`}
                        transform={CCW_FROM_TOP_TRANSFORM}
                      />
                    )}
                  </g>
                )}
              </svg>
              <div className="donut-center">
                <strong>{answered}</strong>
                <span>Questions<br />Answered</span>
              </div>
            </div>
            <span className="dial-glass-glare" aria-hidden="true" />
          </div>
          <div className="donut-details">
            <p className="current-session-score"><strong>{correct} of {answered}</strong><span>correct answers</span></p>
            <p className="current-session-note">
              {answered === 0
                ? "Complete your first Quick Practice set to populate your breakdown."
                : `${stats.sessions} completed sessions · ${incorrect} incorrect answers`}
            </p>
            <div className="split-ratio-groove" aria-hidden="true">
              <svg className="split-ratio-bar" viewBox="0 0 100 6" preserveAspectRatio="none">
                <rect className="split-ratio-track" x="0" y="0" width="100" height="6" rx="3" />
                {answered > 0 && correctPct > 0 && (
                  <rect className="split-bar-correct" x="0" y="0" width={correctPct} height="6" rx="3" fill="#39d98a" />
                )}
                {answered > 0 && incorrectPct > 0 && (
                  <rect className="split-bar-incorrect" x={correctPct} y="0" width={incorrectPct} height="6" rx="3" fill="#ff667d" />
                )}
              </svg>
            </div>
            <div className="donut-legend">
              <div className="legend-row">
                <span className="legend-dot legend-dot-correct" />
                <span>Correct</span>
                <strong>{correct} ({correctPct}%)</strong>
              </div>
              <div className="legend-row">
                <span className="legend-dot legend-dot-incorrect" />
                <span>Incorrect</span>
                <strong>{incorrect} ({incorrectPct}%)</strong>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          className="session-empty"
          role={emptyState === "unavailable" ? "alert" : "status"}
          aria-live={emptyState === "setup-incomplete" ? "polite" : undefined}
        >
          <span aria-hidden="true">◌</span>
          <p>
            {emptyState === "setup-incomplete"
              ? "Saved Quick Practice history will be available after you complete profile setup."
              : "Saved practice history is temporarily unavailable."}
          </p>
        </div>
      )}
      <div className="session-card-footer">
        <Link prefetch={false} className="feature-link text-link" href="/practice/results">
          Review saved results <span aria-hidden="true">↗</span>
        </Link>
      </div>
    </section>
  );
}
