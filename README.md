# RAD Recall UI Sandbox

> **DESIGN SANDBOX. SYNTHETIC DATA ONLY.**
> Never deploy this repository to Production. Never merge it wholesale into the original RAD Recall application.
> It exists so interfaces can be designed and prototyped (for example in Google AI Studio) without any access to real accounts, data or services.

A standalone copy of the RAD Recall web UI (Next.js 16 App Router, React 19, Tailwind 4, CSS modules plus a large glass/theme stylesheet).
Every backend dependency is replaced by an in-memory synthetic implementation. All 41 original application route files are present.

**Design scope:** everything under `/profile` (`/profile`, `/profile/setup`). All other routes are here for context and visual consistency.

## Setup

Requires Node **24.22.3** (see `.nvmrc`) and npm.

```bash
npm ci               # reproducible install from package-lock.json
npm run dev          # http://localhost:3000
```

Open **`/design-states`** first. It links to every route and switches the synthetic account state.

| State | Shows |
|---|---|
| `learner` (default) | Signed in, profile complete, history and stats |
| `setup-incomplete` | Profile exists, setup not completed; assessments redirect to `/profile/setup` |
| `new-user` | Signed in, no profile yet (`/profile/setup` create flow) |
| `unconfirmed` | Email-not-confirmed notices |
| `unavailable` | Error / temporarily-unavailable states |
| `logged-out` | Signed out; protected pages redirect to `/login` |

Commands: `npm run typecheck`, `npm run lint`, `npm run build`, `npm run start`.

Notes
- Under Node 26, `localStorage` errors can occur; set `NODE_OPTIONS=--no-experimental-webstorage`.
- The app needs a Node server (server components, route handlers). If your environment cannot run Next.js, edit the code there and preview locally.
- Data resets when the dev server restarts. Practice and exam sessions are in memory.

## What is in the repository

| Path | Purpose |
|---|---|
| `src/app/**` | All original routes, layouts, components and styles (unchanged UI code) |
| `src/lib/mock/**` | Synthetic backend, preview-state cookie, synthetic data |
| `src/lib/supabase/**` | Mock client only (folder name kept because pages import it; no Supabase code) |
| `src/app/api/**`, `src/app/auth/*/route.ts` | Stub route handlers: original paths and response shapes, no real work |
| `src/app/design-states/**` | Package-only preview index (not a product route) |
| `public/games/**` | 46 standalone anatomy / labeling games (updated set, sanitized) |
| `tools/sanitize-games.py` | Reproducible sanitizer used on the updated games |
| `AGENTS.md` | Editing boundaries for AI Studio and other agents |
| `ROUTE-INVENTORY.md` | Every route and its status |
| `GAME-INTEGRATION.md` | Game mapping, substitutions, asset findings |
| `UI-HANDOFF.md` | What to change, what to preserve, how to hand designs back |
| `FILE-MANIFEST.txt` | SHA-256 of every file |

## Restrictions

- The preview-state cookie is a design affordance, **not authentication**. There is no auth, RLS, rate limiting, origin checking or grading integrity here.
- No credentials, environment variables, databases, email or network services. Do not add any.
- No real learner data, question-bank items, authored exam content or answer keys. All questions are placeholders ("Sample question…").
- Public signup is disabled in the product and the Intake Diagnostic is deferred; both are represented as in the source (`/register` shown for context, `/practice/intake` returns 404).
- Never copy anything from `src/lib/mock`, `src/lib/supabase`, `src/app/design-states` or the stub route handlers into the real application.
- Games load web fonts from Google Fonts when online (the only external request); they work offline with fallback fonts.
