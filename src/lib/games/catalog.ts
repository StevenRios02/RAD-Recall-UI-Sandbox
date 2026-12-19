export type GameCategory = "Anatomy" | "Positioning" | "Image Evaluation";
export type GameAvailability = "available" | "unavailable";

export type GameCatalogEntry = {
  slug: string;
  title: string;
  description: string;
  category: GameCategory;
  tags: string[];
  entryPath: string;
  routePath: string;
  availability: GameAvailability;
};

type GameSource = string | { assetPath: string; routePath: string };

function createGame(
  slug: string,
  title: string,
  category: GameCategory,
  source: GameSource,
  additionalTags: string[] = [],
): GameCatalogEntry {
  const assetPath = typeof source === "string"
    ? `/games/library/${encodeURIComponent(source)}`
    : source.assetPath;
  const routePath = typeof source === "string"
    ? `/games/${slug}`
    : source.routePath;
  const subject = title
    .replace(/^Meet the /, "")
    .replace(/ X-ray Labeling$/, "")
    .replace(/ X-ray Positions$/, "");
  const description = category === "Anatomy"
    ? `Interactive drawing: identify structures of the ${subject}.`
    : category === "Positioning"
      ? `Interactive drawing: review structures in ${subject} positioning views.`
      : `Interactive X-ray labeling: identify structures of the ${subject}.`;

  return {
    slug,
    title,
    description,
    category,
    tags: category === "Anatomy"
      ? ["Interactive drawing", subject, ...additionalTags]
      : category === "Positioning"
        ? ["X-ray", "Positioning views", ...additionalTags]
        : ["X-ray", "Labeling", ...additionalTags],
    // These are public static files. A UI route is not an access boundary; future paid/private games need server-authorized asset delivery.
    entryPath: assetPath,
    routePath,
    availability: "available",
  };
}

export const gameCatalog: GameCatalogEntry[] = [
  createGame("ankle-x-ray-labeling-standalone", "Ankle X-ray Labeling", "Image Evaluation", "ankle-x-ray-labeling-standalone.html"),
  createGame("cervical-spine-x-ray-labeling-standalone", "Cervical Spine X-ray Labeling", "Image Evaluation", "cervical-spine-x-ray-labeling-standalone.html"),
  createGame("chest-x-ray-labeling-standalone", "Chest X-ray Labeling", "Image Evaluation", "chest-x-ray-labeling-standalone.html"),
  createGame("elbow-x-ray-labeling-standalone", "Elbow X-ray Labeling", "Image Evaluation", "elbow-x-ray-labeling-standalone.html"),
  createGame("facial-bones-x-ray-positions-standalone", "Facial Bones X-ray Positions", "Positioning", "facial-bones-x-ray-positions-standalone.html"),
  createGame("foot-x-ray-labeling-standalone", "Foot X-ray Labeling", "Image Evaluation", "foot-x-ray-labeling-standalone.html"),
  createGame("hand-x-ray-labeling-standalone", "Hand X-ray Labeling", "Image Evaluation", "hand-x-ray-labeling-standalone.html"),
  createGame("head-x-ray-labeling-standalone", "Head X-ray Labeling", "Image Evaluation", "head-x-ray-labeling-standalone.html"),
  createGame("knee-x-ray-labeling-standalone", "Knee X-ray Labeling", "Image Evaluation", "knee-x-ray-labeling-standalone.html"),
  createGame("lumbar-spine-x-ray-labeling-standalone", "Lumbar Spine X-ray Labeling", "Image Evaluation", "lumbar-spine-x-ray-labeling-standalone.html"),
  createGame("meet-the-carpal-bones-standalone", "Meet the Carpal Bones", "Anatomy", "meet-the-carpal-bones-standalone.html"),
  createGame("meet-the-cervical-spine-standalone", "Meet the Cervical Spine", "Anatomy", "meet-the-cervical-spine-standalone.html"),
  createGame("meet-the-clavicle-standalone", "Meet the Clavicle", "Anatomy", "meet-the-clavicle-standalone.html"),
  createGame("meet-the-elbow-standalone", "Meet the Elbow", "Anatomy", "meet-the-elbow-standalone.html"),
  createGame("meet-the-ethmoid-bone-standalone", "Meet the Ethmoid Bone", "Anatomy", "meet-the-ethmoid-bone-standalone.html"),
  createGame("meet-the-foot-standalone", "Meet the Foot", "Anatomy", "meet-the-foot-standalone.html"),
  createGame("meet-the-forearm-standalone", "Meet the Forearm", "Anatomy", "meet-the-forearm-standalone.html"),
  createGame("meet-the-frontal-bone-standalone", "Meet the Frontal Bone", "Anatomy", "meet-the-frontal-bone-standalone.html"),
  createGame("meet-the-hand", "Meet the Hand", "Anatomy", {
    assetPath: "/games/meet-the-hand.html",
    routePath: "/games/meet-the-hand",
  }),
  createGame("meet-the-hand-and-wrist-standalone", "Meet the Hand and Wrist", "Anatomy", "meet-the-hand-and-wrist-standalone.html"),
  createGame("meet-the-humerus-standalone", "Meet the Humerus", "Anatomy", "meet-the-humerus-standalone.html"),
  createGame("meet-the-knee-standalone", "Meet the Knee", "Anatomy", "meet-the-knee-standalone.html"),
  createGame("meet-the-lumbar-spine-standalone", "Meet the Lumbar Spine", "Anatomy", "meet-the-lumbar-spine-standalone.html"),
  createGame("meet-the-mandible-standalone", "Meet the Mandible", "Anatomy", "meet-the-mandible-standalone.html"),
  createGame("meet-the-maxilla-standalone", "Meet the Maxilla", "Anatomy", "meet-the-maxilla-standalone.html"),
  createGame("meet-the-occipital-bone-standalone", "Meet the Occipital Bone", "Anatomy", "meet-the-occipital-bone-standalone.html"),
  createGame("meet-the-orbits-standalone", "Meet the Orbits", "Anatomy", "meet-the-orbits-standalone.html"),
  createGame("meet-the-parietal-bone-standalone", "Meet the Parietal Bone", "Anatomy", "meet-the-parietal-bone-standalone.html"),
  createGame("meet-the-pelvis-and-hip-standalone", "Meet the Pelvis and Hip", "Anatomy", "meet-the-pelvis-and-hip-standalone.html"),
  createGame("meet-the-sacrum-and-coccyx-standalone", "Meet the Sacrum and Coccyx", "Anatomy", "meet-the-sacrum-and-coccyx-standalone.html"),
  createGame("meet-the-scapula-standalone", "Meet the Scapula", "Anatomy", "meet-the-scapula-standalone.html"),
  createGame("meet-the-shoulder-standalone", "Meet the Shoulder", "Anatomy", "meet-the-shoulder-standalone.html"),
  createGame("meet-the-skull-base-standalone", "Meet the Skull Base", "Anatomy", "meet-the-skull-base-standalone.html"),
  createGame("meet-the-skull-standalone", "Meet the Skull", "Anatomy", "meet-the-skull-standalone.html"),
  createGame("meet-the-small-facial-bones-standalone", "Meet the Small Facial Bones", "Anatomy", "meet-the-small-facial-bones-standalone.html"),
  createGame("meet-the-sphenoid-bone-standalone", "Meet the Sphenoid Bone", "Anatomy", "meet-the-sphenoid-bone-standalone.html"),
  createGame("meet-the-temporal-bone-standalone", "Meet the Temporal Bone", "Anatomy", "meet-the-temporal-bone-standalone.html"),
  createGame("meet-the-thoracic-spine-standalone", "Meet the Thoracic Spine", "Anatomy", "meet-the-thoracic-spine-standalone.html"),
  createGame("meet-the-tib-fib-standalone", "Meet the Tib-Fib", "Anatomy", "meet-the-tib-fib-standalone.html"),
  createGame("nasal-bones-x-ray-positions-standalone", "Nasal Bones X-ray Positions", "Positioning", "nasal-bones-x-ray-positions-standalone.html"),
  createGame("orbit-x-ray-positions-standalone", "Orbit X-ray Positions", "Positioning", "orbit-x-ray-positions-standalone.html"),
  createGame("pelvis-x-ray-labeling-standalone", "Pelvis X-ray Labeling", "Image Evaluation", "pelvis-x-ray-labeling-standalone.html"),
  createGame("shoulder-x-ray-labeling-standalone", "Shoulder X-ray Labeling", "Image Evaluation", "shoulder-x-ray-labeling-standalone.html"),
  createGame("sinus-x-ray-positions-standalone", "Sinus X-ray Positions", "Positioning", "sinus-x-ray-positions-standalone.html"),
  createGame("thoracic-spine-x-ray-labeling-standalone", "Thoracic Spine X-ray Labeling", "Image Evaluation", "thoracic-spine-x-ray-labeling-standalone.html"),
  createGame("wrist-x-ray-labeling-standalone", "Wrist X-ray Labeling", "Image Evaluation", "wrist-x-ray-labeling-standalone.html"),
];

export const gameCategories: GameCategory[] = ["Anatomy", "Positioning", "Image Evaluation"];

export function getAvailableGames() {
  return gameCatalog.filter((game) => game.availability === "available");
}

export function getGameBySlug(slug: string) {
  return gameCatalog.find((game) => game.slug === slug && game.availability === "available");
}
