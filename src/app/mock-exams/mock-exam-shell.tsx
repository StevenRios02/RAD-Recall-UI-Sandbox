import type { ReactNode } from "react";
import { LearnerShell } from "../learner-shell";
import styles from "./mock-exam-glass.module.css";

export function MockExamShell({ children }: { children: ReactNode }) {
  return <LearnerShell active="mock-exams"><div className={styles.surface}>{children}</div></LearnerShell>;
}
