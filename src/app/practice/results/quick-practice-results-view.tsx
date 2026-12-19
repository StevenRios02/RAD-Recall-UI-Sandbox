import Link from "next/link";
import type {
  QuickPracticeResult,
  QuickPracticeStats,
  QuickPracticeSummary,
} from "@/lib/practice/quick-practice-protocol";
import styles from "../phase3-practice.module.css";

function PageHeading() {
  return (
    <>
      <p className="page-eyebrow">SAVED STUDY ACTIVITY</p>
      <h1 className="page-title">Quick Practice results</h1>
    </>
  );
}

export function QuickPracticeResultDetail({ result }: { result: QuickPracticeResult }) {
  const { summary, items } = result;
  return (
    <div className={"page-stack " + styles.practicePage + " " + styles.resultsPage}>
      <PageHeading />
      <section className={"session-card " + styles.resultCard} aria-label="Session score">
        <h2 className="sr-only">Session score</h2>
        <p><strong>{summary.correct} of {summary.answered}</strong> answered correctly</p>
        <p>{summary.totalQuestions} questions · {summary.unanswered} unanswered · {summary.accuracy}% accuracy</p>
        <p>Ended {new Date(summary.finalizedAt).toLocaleString()}</p>
      </section>
      <ol className={styles.resultItems} aria-label="Saved session questions">
        {items.map((item) => (
          <li className={"question-panel " + styles.resultItem} key={item.position}>
            <p className="panel-kicker">
              QUESTION {item.position}
              {item.isCorrect === undefined ? " · UNANSWERED" : item.isCorrect ? " · CORRECT" : " · INCORRECT"}
            </p>
            <h2 className="question-title">{item.question.question}</h2>
            <ol className={styles.resultChoices}>
              {item.question.choices.map((choice, index) => (
                <li key={index}>
                  {choice}
                  {item.isCorrect !== undefined && index === item.correctChoiceIndex ? " — Correct answer" : ""}
                  {item.isCorrect !== undefined && index === item.selectedChoiceIndex && index !== item.correctChoiceIndex ? " — Your answer" : ""}
                </li>
              ))}
            </ol>
            {item.isCorrect !== undefined && (
              <>
                <h3>Explanation</h3>
                <p>{item.explanation}</p>
              </>
            )}
          </li>
        ))}
      </ol>
      <Link className={styles.resultLink} href="/practice/results">All saved results</Link>
    </div>
  );
}

export function QuickPracticeResultsHistory({
  history,
  stats,
}: {
  history: QuickPracticeSummary[];
  stats: QuickPracticeStats;
}) {
  return (
    <div className={"page-stack " + styles.practicePage + " " + styles.resultsPage}>
      <PageHeading />
      <section className={"session-card " + styles.resultCard} aria-labelledby="practice-totals-heading">
        <h2 id="practice-totals-heading">Practice totals</h2>
        <p>{stats.sessions} saved sessions · {stats.answered} answers · {stats.correct} correct · {stats.incorrect} incorrect</p>
      </section>
      {history.length === 0 ? (
        <p className={styles.emptyState} role="status" aria-live="polite">
          No completed Quick Practice sessions yet.
        </p>
      ) : (
        <ol className={styles.resultItems} aria-label="Saved Quick Practice sessions">
          {history.map((session) => (
            <li className={"session-card " + styles.resultItem} key={session.attemptId}>
              <h2>{session.correct} of {session.answered} correct</h2>
              <p>{session.totalQuestions} questions · {session.unanswered} unanswered · {session.accuracy}% accuracy</p>
              <p>Ended {new Date(session.finalizedAt).toLocaleString()}</p>
              <Link className={styles.resultLink} href={"/practice/results?id=" + encodeURIComponent(session.attemptId)}>
                Review this session
              </Link>
            </li>
          ))}
        </ol>
      )}
      <Link className={"button button-primary " + styles.action + " " + styles.mainAction} href="/practice/quick">
        Start Quick Practice
      </Link>
    </div>
  );
}
