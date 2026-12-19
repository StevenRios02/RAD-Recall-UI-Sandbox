import Link from "next/link";
import { LearnerShell } from "../../learner-shell";
import { MeetTheHandEmbed } from "./game-embed";
import styles from "../games-glass.module.css";

export default function MeetTheHandPage() {
  return <LearnerShell active="games"><div className={`page-stack ${styles.surface}`}>
    <div className="session-topline"><Link className="quiet-link" href="/games">← Back to Games</Link><Link className="quiet-link" href="/dashboard">Dashboard</Link></div>
    <p className="page-eyebrow">GAMES · ANATOMY</p><h1 className="page-title">Meet the Hand</h1><p className="page-subtitle">Explore first or jump into quiz mode.</p>
    <MeetTheHandEmbed />
  </div></LearnerShell>;
}
