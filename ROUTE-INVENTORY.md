# ROUTE-INVENTORY

Updated 2026-12-19 for the UI design sandbox (derived from the sanitized `RAD_Recall_GAS_UI_2026-12-19.zip`, SHA-256 `267d2361…4017`). Originally generated from the authorized source workspace `rad-recall-release-validation`
(accepted 172-file Production manifest `4fa8c1d5…430b` plus the locally accepted authenticated
logo-navigation fix) and compared file-by-file against this package.

**Comparison result:** the source defines **41 route files** (26 pages + 15 route handlers).
All 41 exist in this package at the same paths; none were omitted. Two **package-only** helper
routes were added (marked ⚙). `/games/[slug]` is one dynamic route that expands to 45 static
library game URLs (see bottom).

Legend
- **Full** — original page code, unchanged; needs no backend data.
- **Mocked** — original page code, unchanged, fed by the synthetic in-memory backend.
- **Limited** — renders, but part of the source behavior cannot be previewed (reason given).
- **Stub** — route handler keeps the original path and response shape but does nothing real.
- ⚙ — package-only helper, not a RAD Recall route.

"State" refers to the preview account states selectable at `/design-states`
(`learner` is the default).

## Pages

| Route | Group | Status | Notes |
|---|---|---|---|
| `/` | Public | Full | Landing + waitlist form. The form posts to the `/api/waitlist` stub (always "success"). |
| `/login` | Public | Full | Posts to the `/auth/login` stub. Any non-empty email/password "signs in" (design-preview cookie only). |
| `/register` | Public | Full | Public signup is disabled in production; page kept for design context. Posts to the `/auth/register` stub. |
| `/auth/forgot-password` | Public | Full | Posts to the `/api/auth/recovery-request` stub. |
| `/auth/resend-confirmation` | Public | Full | Posts to the `/api/auth/resend-confirmation` stub. |
| `/auth/invite` | Public | Full | Reads `?token_hash=`; any value works. Posts to the `/api/auth/invite` stub. |
| `/auth/recovery` | Public | Full | Reads `?token_hash=`; any value works. Posts to the `/api/auth/recovery` stub. |
| `/auth/result` | Public | Full | `?state=confirmation-error`, `callback-error`, `rate-limited`, `temporarily-unavailable`. |
| `/privacy` | Public | Full | Static. |
| **`/profile`** | **Profile** | **Mocked** | Edit profile + change password. All states render (confirm-email, unavailable, edit form). Logo → `/dashboard`. |
| **`/profile/setup`** | **Profile** | **Mocked** | Account setup. States: `new-user` (create), `setup-incomplete` (complete setup), `unconfirmed`, `unavailable`. In `learner` state it redirects to `/dashboard`, as in source. Logo → `/dashboard`. |
| `/dashboard` | Learner | Mocked | Synthetic profile, exam countdown, stats (14 sessions, 126 answered, 91 correct). `setup-incomplete` shows the setup banner and "After setup" placeholders. |
| `/practice` | Learner | Full | Static mode chooser. |
| `/practice/quick` | Learner | Mocked | Full session loop (start → answer → feedback → next → end) against 12 synthetic sample questions. In-memory, resets on server restart. |
| `/practice/results` | Learner | Mocked | Synthetic history (8 sessions) + stats; `?id=<uuid>` shows a detail view (e.g. `5a0c0000-0000-4000-8000-000000000008`); your own just-ended session appears at the top. |
| `/practice/session` | Learner | Full | Legacy redirect to `/practice/quick`, as in source. |
| `/practice/intake` | Learner | **Limited** | Intake Diagnostic is deferred in source and returns 404 (`notFound()`); preserved. No Intake question content is included. |
| `/mock-exams` | Learner | Mocked | Catalog with a "published" synthetic exam; start/resume works. |
| `/mock-exams/attempt` | Learner | Mocked | Full 230-item timed session UI (single, multi-select and ordered item types, pilots, flagging, autosave with revision handling). Items are generated placeholders ("Sample item N"). Reached via Start on `/mock-exams`. |
| `/mock-exams/results` | Learner | Mocked | Any `?id=` shows a sample completed result (≈78%) with 230-item review, or your own submitted attempt. Sample: `5e1a0000-0000-4000-8000-0000000000e1`. |
| `/mock-exams/review` | Learner | **Limited** | Restricted reviewer flow. No reviewer grants exist in the package, so it shows the "Review access unavailable" state only. |
| `/games` | Learner | Full | Catalog of 46 games (3 new games added from the updated anatomy set; see `GAME-INTEGRATION.md`). |
| `/games/[slug]` | Learner | Full | 45 library game pages. 41 are the updated anatomy games with synthetic placeholder practice questions; 4 are retained X-ray Positions games. |
| `/games/meet-the-hand` | Learner | Full | Original public static game, retained (no confirmed replacement; see `GAME-INTEGRATION.md`). |
| `/games/meet-the-hand-standalone` | Legacy | Full | Redirect to `/games/meet-the-hand`. |
| `/games/meet-the-hand-standalone-1` | Legacy | Full | Redirect to `/games/meet-the-hand`. |
| ⚙ `/design-states` | Package-only | — | Index of preview states and links to every route. Plain, unstyled. |

## Route handlers (all Stub)

| Route | Method(s) | Stub behavior |
|---|---|---|
| `/auth/login` | POST | Validates that email/password are present, sets the preview cookie to `learner`, returns `{ ok: true }`. No credential check. |
| `/auth/logout` | POST | Sets preview cookie to `logged-out`, returns `{ ok: true }`. |
| `/auth/register` | POST | Returns `202 { ok: true }`. Creates nothing. |
| `/auth/callback` | GET | Redirects to `/dashboard` (preview cookie → learner). `?state=<auth-result state>` redirects to `/auth/result`. |
| `/auth/confirm` | GET | Same as `/auth/callback`. |
| `/api/auth/invite` | POST | `200 { ok: true }`. |
| `/api/auth/recovery` | POST | `200 { ok: true }`. |
| `/api/auth/recovery-request` | POST | `200 { ok: true, message }`. Sends no email. |
| `/api/auth/resend-confirmation` | POST | `200 { ok: true, message }`. Sends no email. |
| `/api/auth/password-change` | POST | `200 { ok: true }`. Changes nothing. |
| `/api/profile` | POST, PATCH | Validates with the original zod schema, stores names/exam date in server memory, returns `{ ok: true }`; POST also switches the preview state to `learner`. Respects `logged-out`/`unconfirmed`/`unavailable` states. |
| `/api/waitlist` | POST | `202 { ok: true, message }`. Stores nothing. |
| `/api/practice/session` | POST | Same actions (`start`, `answer`, `next`, `end`) and payload shapes as source; synthetic questions; in-memory. Eligibility errors follow the preview state. |
| `/api/practice/intake-assessment` | POST | Always `403` (feature deferred). |
| `/api/mock-exams/attempt` | POST | Same actions (`start`, `reviewStart`, `load`, `save`, `submit`, `result`) and shapes as source; synthetic exam; in-memory. |
| ⚙ `/design-states/set` | GET | Sets the preview-state cookie and redirects to a same-origin path. |

## Totals

- Source route files: **41** (26 pages, 15 handlers) — all present.
- Package route files: **43** (41 source + 2 package-only helpers).
- Concrete game URLs under `/games/[slug]`: **45** (+ `/games/meet-the-hand`) = 46 catalog games. No route files were added by the game integration.
- `/profile` routes: **2** (`/profile`, `/profile/setup`) — both full UI, both Mocked.
