import Link from "next/link";
import { LearnerShell } from "../learner-shell";
import styles from "./phase3-practice.module.css";

export default function PracticePage() {
  return (
    <LearnerShell active="practice">
      <div className={"page-stack " + styles.practicePage}>
        <header className={styles.intro}>
          <p className="page-eyebrow">YOUR STUDY TOOLS</p>
          <h1 className="page-title">Practice</h1>
          <p className="page-subtitle">
            Build confidence one question at a time with focused practice and clear explanations.
          </p>
        </header>

        <section className={"practice-mode-card " + styles.modeCard} aria-labelledby="quick-practice-title">
          <div className={"practice-mode-mark " + styles.modeMark} aria-hidden="true">◎</div>
          <div className={styles.modeCopy}>
            <p className="panel-kicker">AVAILABLE NOW</p>
            <h2 id="quick-practice-title">Quick Practice</h2>
            <p>Open-ended questions with saved answers and immediate explanations</p>
            <Link className={"button button-primary " + styles.action} href="/practice/quick">
              Start Quick Practice <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className={"practice-mode-count " + styles.modeCount} aria-label="Open-ended practice">
            <strong aria-hidden="true">∞</strong>
            <span>open-ended</span>
          </div>
        </section>

        <p className={styles.sessionNote}>
          Quick Practice saves each answer before showing feedback. End your session whenever you are ready to review.
        </p>
      </div>
    </LearnerShell>
  );
}
