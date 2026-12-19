import Link from "next/link";
import { ArrowMark, LearnerShell, PageEyebrow } from "../learner-shell";
import { gameCategories, getAvailableGames } from "@/lib/games/catalog";
import styles from "./games-glass.module.css";

export default function GamesPage() {
  const availableGames = getAvailableGames();

  return <LearnerShell active="games"><div className={`page-stack ${styles.surface}`}>
    <PageEyebrow>LEARNING TOOLS · INTERACTIVE REVIEW</PageEyebrow>
    <h1 className="page-title">Games</h1>
    <p className="page-subtitle">Interactive study tools for radiography learning. Activity inside a game stays in that game and isn’t tracked by RAD Recall.</p>
    {availableGames.length === 0 ? <section className="games-empty" aria-live="polite"><h2>No games available yet</h2><p>Check back when learning games are added to the library.</p></section> : <div className="games-category-list">
      {gameCategories.map((category) => {
        const games = availableGames.filter((game) => game.category === category);
        if (games.length === 0) return null;
        return <section className="games-category" key={category} aria-labelledby={`games-${category.toLowerCase().replaceAll(" ", "-")}`}>
          <div className="games-category-heading"><h2 id={`games-${category.toLowerCase().replaceAll(" ", "-")}`}>{category}</h2><span>{games.length} games</span></div>
          <div className="games-library-grid">
            {games.map((game) => <article className="games-library-card" key={game.slug}>
              <div className="games-card-topline"><span className="games-card-eyebrow">{game.category}</span><span className="games-card-mark" aria-hidden="true">✦</span></div>
              <h3>{game.title}</h3>
              <p className="games-card-description">{game.description}</p>
              <p className="games-card-meta" aria-label={`${game.title} tags`}>
                {game.tags.join(" · ")}
              </p>
              <Link href={game.routePath} className="games-play-link">Play game <ArrowMark /></Link>
            </article>)}
          </div>
        </section>;
      })}
    </div>}
  </div></LearnerShell>;
}
