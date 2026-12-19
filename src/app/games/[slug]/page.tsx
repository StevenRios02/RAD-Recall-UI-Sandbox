import Link from "next/link";
import { ArrowMark, LearnerShell, PageEyebrow } from "../../learner-shell";
import { GamePlayerFrame } from "../game-player-frame";
import { gameCatalog, getGameBySlug } from "@/lib/games/catalog";
import styles from "../games-glass.module.css";

export function generateStaticParams() {
  return gameCatalog
    .filter(({ entryPath }) => entryPath.startsWith("/games/library/"))
    .map(({ slug }) => ({ slug }));
}

// The route resolves the catalog entry from the URL before rendering. Allow this small page to block during navigation.
export const instant = false;

export default async function GamePlayerPage({ params }: PageProps<"/games/[slug]">) {
  const { slug } = await params;
  const game = getGameBySlug(slug);

  if (!game) {
    return <LearnerShell active="games"><div className={`page-stack ${styles.surface}`}>
      <div className="game-unavailable" role="status">
        <div className="unavailable-illustration" aria-hidden="true"><span>?</span><i /><b /></div>
        <div>
          <p className="unavailable-tag">GAMES LIBRARY</p>
          <h1>Game not available</h1>
          <p>This game link may be incorrect or the game may no longer be in the library.</p>
          <Link className="button button-primary" href="/games">Back to Games <ArrowMark /></Link>
        </div>
      </div>
    </div></LearnerShell>;
  }

  return <LearnerShell active="games"><div className={`page-stack ${styles.surface}`}>
    <div className="session-topline"><Link className="quiet-link" href="/games">← Back to Games</Link></div>
    <PageEyebrow>GAMES · {game.category.toUpperCase()}</PageEyebrow>
    <h1 className="page-title">{game.title}</h1>
    <p className="page-subtitle">{game.description}</p>
    <ul className="game-player-tags" aria-label={`${game.title} tags`}>
      {game.tags.map((tag) => <li key={tag}>{tag}</li>)}
    </ul>
    <GamePlayerFrame game={game} />
  </div></LearnerShell>;
}
