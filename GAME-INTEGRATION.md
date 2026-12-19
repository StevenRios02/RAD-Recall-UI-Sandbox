# GAME-INTEGRATION

How the updated anatomy games (`FINAL ANATOMY GAMES.zip`, dated 28 November 2026, SHA-256
`cd5a079c5d7e263eceedb23713a4c6e2d38d2ede9d8401b37ee288c635ae2a5a`) were integrated into this sandbox.
Neither original archive was modified; the updated games remain the reference for later implementation and content review.

## Summary

| | Count |
|---|---|
| Games in the updated archive (excluding two "start here" index pages) | 41 (28 Learn the Anatomy, 13 X-ray Labeling) |
| Replaced existing game (exact title/slug match, same route) | 38 |
| New game (no counterpart existed; new catalog entry) | 3 |
| Existing game with no updated version (retained unchanged) | 4 (+ `meet-the-hand.html`) |
| Catalog games now | 46 (45 library files + `meet-the-hand`) |

Mapping rule: the updated file name was converted to the existing slug convention (`Meet the Elbow.html` → `meet-the-elbow-standalone.html`)
and matched **exactly** against the existing library. Nothing was matched by guesswork. Existing file names and catalog slugs were kept,
so every existing `/games/<slug>` route and asset path is unchanged.

## Sanitization performed (restricted content removed)

Every one of the 41 updated games embeds a `const BANK = [...]` array of real question-bank items (about 1,390 in total): each with an
internal item ID (`Q###`), question text, options, correct-answer index and rationale. The archive README marks them internal pending SME review.
`tools/sanitize-games.py` replaces each array with **10 synthetic placeholder items** of the same shape (`id`, `t`, `o`, `a`, `w`), e.g. `SAMPLE-meet-the-elbow-01`
("Sample question 1 about the elbow…", options "Sample option A–D", "Sample rationale…"). Every fourth item has a longer multi-line stem so wrapping can be tested.

Also changed, nothing else:
- intro text "five exam-style questions from the Rad Recall question bank" → "five synthetic placeholder questions (sample content only)";
- the feedback suffix "(Question bank item Q###)" → "(Sample item SAMPLE-…)";
- two code comments that cited the question bank.

Byte-comparison against the originals shows each sanitized file differs only in those lines (same line count; ≤ 6 changed lines per file).
The Explore/Quiz logic, scoring, navigation, drawings, radiographs, credits, styles and the "practice questions" section (5 per set, "New questions" deals more) are preserved.
The `BANK`/`bq-*` identifiers in the code were deliberately left alone so mechanics are untouched.

The 43 games that were already in the sanitized application archive were also inspected: none contains question-bank items, answers or rationales.

## Supabase, signed URLs and external assets

Inspected all 46 game files (and the app wrappers `game-player-frame.tsx`, `game-embed.tsx`):
- **No Supabase Storage dependency.** No `supabase`, `storage/v1`, `createSignedUrl`, `/object/sign`, `token=`, `Signature=`, S3/CloudFront/Blob or Firebase references.
- **No signed or external image URLs.** All 32 SVG `<image>` elements (the radiographs in the X-ray games) are **embedded `data:` URIs**; anatomy illustrations are inline SVG.
  A missing network or storage therefore cannot produce broken images, null responses or initialization failures, and no placeholders or downloads were needed.
  Image dimensions and labeling coordinates are untouched.
- **No scripts, `fetch`, XHR, WebSocket, workers or dynamic imports.** Each game is self-contained.
- **Only external reference: Google Fonts** (`https://fonts.googleapis.com`, a `<link>` in all 46 files). CSS has fallback stacks; offline the games render with fallback fonts.
- Text links only (not loaded): Wikimedia Commons and Creative Commons licence/credit links under the radiographs.
- State: `localStorage` keys such as `elbow-found` (found parts), per game; no accounts or network.

Verified in headless Chrome with all non-localhost DNS blocked (`--host-resolver-rules="MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"`):
46 of 46 games load with **0 script exceptions**; the only failed request is the Google Fonts stylesheet; the 41 updated games render 5 practice questions, "New questions" deals 5 more,
and answering shows "(Sample item SAMPLE-…)"; Quiz mode populates in all 46; all radiograph images are embedded and sized (the one hidden lateral view in Thoracic Spine is toggled on demand).

## Mapping table

| Updated archive file | Folder | Sandbox asset (`public/games/library/`) | Route | Status | Removed bank items |
|---|---|---|---|---|---|
| Meet the Carpal Bones.html | Learn the Anatomy | `meet-the-carpal-bones-standalone.html` | `/games/meet-the-carpal-bones-standalone` | New | 25 |
| Meet the Cervical Spine.html | Learn the Anatomy | `meet-the-cervical-spine-standalone.html` | `/games/meet-the-cervical-spine-standalone` | Replaced | 38 |
| Meet the Clavicle.html | Learn the Anatomy | `meet-the-clavicle-standalone.html` | `/games/meet-the-clavicle-standalone` | Replaced | 27 |
| Meet the Elbow.html | Learn the Anatomy | `meet-the-elbow-standalone.html` | `/games/meet-the-elbow-standalone` | Replaced | 37 |
| Meet the Ethmoid Bone.html | Learn the Anatomy | `meet-the-ethmoid-bone-standalone.html` | `/games/meet-the-ethmoid-bone-standalone` | Replaced | 6 |
| Meet the Foot.html | Learn the Anatomy | `meet-the-foot-standalone.html` | `/games/meet-the-foot-standalone` | Replaced | 56 |
| Meet the Forearm.html | Learn the Anatomy | `meet-the-forearm-standalone.html` | `/games/meet-the-forearm-standalone` | Replaced | 13 |
| Meet the Frontal Bone.html | Learn the Anatomy | `meet-the-frontal-bone-standalone.html` | `/games/meet-the-frontal-bone-standalone` | Replaced | 7 |
| Meet the Hand and Wrist.html | Learn the Anatomy | `meet-the-hand-and-wrist-standalone.html` | `/games/meet-the-hand-and-wrist-standalone` | New | 76 |
| Meet the Humerus.html | Learn the Anatomy | `meet-the-humerus-standalone.html` | `/games/meet-the-humerus-standalone` | Replaced | 16 |
| Meet the Knee.html | Learn the Anatomy | `meet-the-knee-standalone.html` | `/games/meet-the-knee-standalone` | Replaced | 55 |
| Meet the Lumbar Spine.html | Learn the Anatomy | `meet-the-lumbar-spine-standalone.html` | `/games/meet-the-lumbar-spine-standalone` | Replaced | 42 |
| Meet the Mandible.html | Learn the Anatomy | `meet-the-mandible-standalone.html` | `/games/meet-the-mandible-standalone` | Replaced | 26 |
| Meet the Maxilla.html | Learn the Anatomy | `meet-the-maxilla-standalone.html` | `/games/meet-the-maxilla-standalone` | Replaced | 25 |
| Meet the Occipital Bone.html | Learn the Anatomy | `meet-the-occipital-bone-standalone.html` | `/games/meet-the-occipital-bone-standalone` | Replaced | 10 |
| Meet the Orbits.html | Learn the Anatomy | `meet-the-orbits-standalone.html` | `/games/meet-the-orbits-standalone` | Replaced | 20 |
| Meet the Parietal Bone.html | Learn the Anatomy | `meet-the-parietal-bone-standalone.html` | `/games/meet-the-parietal-bone-standalone` | Replaced | 5 |
| Meet the Pelvis and Hip.html | Learn the Anatomy | `meet-the-pelvis-and-hip-standalone.html` | `/games/meet-the-pelvis-and-hip-standalone` | Replaced | 58 |
| Meet the Sacrum and Coccyx.html | Learn the Anatomy | `meet-the-sacrum-and-coccyx-standalone.html` | `/games/meet-the-sacrum-and-coccyx-standalone` | Replaced | 21 |
| Meet the Scapula.html | Learn the Anatomy | `meet-the-scapula-standalone.html` | `/games/meet-the-scapula-standalone` | Replaced | 13 |
| Meet the Shoulder.html | Learn the Anatomy | `meet-the-shoulder-standalone.html` | `/games/meet-the-shoulder-standalone` | Replaced | 60 |
| Meet the Skull Base.html | Learn the Anatomy | `meet-the-skull-base-standalone.html` | `/games/meet-the-skull-base-standalone` | Replaced | 24 |
| Meet the Skull.html | Learn the Anatomy | `meet-the-skull-standalone.html` | `/games/meet-the-skull-standalone` | Replaced | 47 |
| Meet the Small Facial Bones.html | Learn the Anatomy | `meet-the-small-facial-bones-standalone.html` | `/games/meet-the-small-facial-bones-standalone` | Replaced | 22 |
| Meet the Sphenoid Bone.html | Learn the Anatomy | `meet-the-sphenoid-bone-standalone.html` | `/games/meet-the-sphenoid-bone-standalone` | Replaced | 10 |
| Meet the Temporal Bone.html | Learn the Anatomy | `meet-the-temporal-bone-standalone.html` | `/games/meet-the-temporal-bone-standalone` | Replaced | 31 |
| Meet the Thoracic Spine.html | Learn the Anatomy | `meet-the-thoracic-spine-standalone.html` | `/games/meet-the-thoracic-spine-standalone` | Replaced | 26 |
| Meet the Tib-Fib.html | Learn the Anatomy | `meet-the-tib-fib-standalone.html` | `/games/meet-the-tib-fib-standalone` | Replaced | 13 |
| Ankle X-ray Labeling.html | X-ray Labeling | `ankle-x-ray-labeling-standalone.html` | `/games/ankle-x-ray-labeling-standalone` | Replaced | 31 |
| Cervical Spine X-ray Labeling.html | X-ray Labeling | `cervical-spine-x-ray-labeling-standalone.html` | `/games/cervical-spine-x-ray-labeling-standalone` | Replaced | 38 |
| Chest X-ray Labeling.html | X-ray Labeling | `chest-x-ray-labeling-standalone.html` | `/games/chest-x-ray-labeling-standalone` | Replaced | 55 |
| Elbow X-ray Labeling.html | X-ray Labeling | `elbow-x-ray-labeling-standalone.html` | `/games/elbow-x-ray-labeling-standalone` | Replaced | 37 |
| Foot X-ray Labeling.html | X-ray Labeling | `foot-x-ray-labeling-standalone.html` | `/games/foot-x-ray-labeling-standalone` | Replaced | 56 |
| Hand X-ray Labeling.html | X-ray Labeling | `hand-x-ray-labeling-standalone.html` | `/games/hand-x-ray-labeling-standalone` | Replaced | 40 |
| Head X-ray Labeling.html | X-ray Labeling | `head-x-ray-labeling-standalone.html` | `/games/head-x-ray-labeling-standalone` | Replaced | 47 |
| Knee X-ray Labeling.html | X-ray Labeling | `knee-x-ray-labeling-standalone.html` | `/games/knee-x-ray-labeling-standalone` | Replaced | 55 |
| Lumbar Spine X-ray Labeling.html | X-ray Labeling | `lumbar-spine-x-ray-labeling-standalone.html` | `/games/lumbar-spine-x-ray-labeling-standalone` | Replaced | 42 |
| Pelvis X-ray Labeling.html | X-ray Labeling | `pelvis-x-ray-labeling-standalone.html` | `/games/pelvis-x-ray-labeling-standalone` | Replaced | 58 |
| Shoulder X-ray Labeling.html | X-ray Labeling | `shoulder-x-ray-labeling-standalone.html` | `/games/shoulder-x-ray-labeling-standalone` | Replaced | 60 |
| Thoracic Spine X-ray Labeling.html | X-ray Labeling | `thoracic-spine-x-ray-labeling-standalone.html` | `/games/thoracic-spine-x-ray-labeling-standalone` | New | 26 |
| Wrist X-ray Labeling.html | X-ray Labeling | `wrist-x-ray-labeling-standalone.html` | `/games/wrist-x-ray-labeling-standalone` | Replaced | 36 |

## New games (added to `src/lib/games/catalog.ts`)

- **Meet the Carpal Bones** — no existing counterpart.
- **Thoracic Spine X-ray Labeling** — no existing counterpart (the anatomy game *Meet the Thoracic Spine* was already present and was replaced).
- **Meet the Hand and Wrist** — **ambiguous, needs your decision.** The sandbox already has *Meet the Hand* (`/games/meet-the-hand`, asset `/games/meet-the-hand.html`, plus two legacy redirect routes).
  It is unclear whether *Hand and Wrist* is meant to supersede it. It was **not** treated as a replacement: *Meet the Hand* is retained and *Hand and Wrist* was added as a separate game.

No route files were added or removed; new games are served by the existing dynamic `/games/[slug]` route.

## Existing games with no updated version (retained unchanged)

- **Facial Bones X-ray Positions** — `facial-bones-x-ray-positions-standalone.html`
- **Nasal Bones X-ray Positions** — `nasal-bones-x-ray-positions-standalone.html`
- **Orbit X-ray Positions** — `orbit-x-ray-positions-standalone.html`
- **Sinus X-ray Positions** — `sinus-x-ray-positions-standalone.html`
- **Meet the Hand** — `public/games/meet-the-hand.html` (route `/games/meet-the-hand`; see ambiguity above)

## Not integrated

The two "(start here)" index pages (`_Learn the Anatomy (start here).html`, `_X-ray Labeling Games (start here).html`) are file-system launchers that open sibling files by relative path.
The application's `/games` catalog replaces them, so they were not copied.

## Reproducing

```bash
python3 -I tools/sanitize-games.py "/path/to/RAD Recall Anatomy Games"
```
The script reads the archive read-only and rewrites only `public/games/library/<slug>-standalone.html`. Do not re-run it against a different archive without re-checking the residual scan below.

Residual scan (must return nothing): `grep -rnE "question bank|Question bank|bank item|\"Q[0-9]{3,4}\"|v2\.0" public/games`.

## Content-review flags retained

Seven X-ray game data blocks (also present in the previously accepted sanitized archive) carry authoring `"status"` strings such as
"New (Oct 2026); AI-written, image-checked; needs SME review" attached to image descriptions. They are image-description review flags, not question-bank content, and were left as delivered; review them during content QA.
