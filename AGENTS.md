# AGENTS.md — editing boundaries (Google AI Studio and other agents)

This is a **UI design sandbox with synthetic data**. Read `README.md` first.

## Goal
Redesign and refine the UI under **`/profile`** (`/profile` and `/profile/setup`) and the shared account shell it uses. Keep every other route visually consistent.

## You MAY edit
- `src/app/profile/**` (components, forms, layout, copy-neutral styling)
- `src/app/ui/account-theme-shell.tsx`, `src/app/ui/account-theme.css`, `src/app/ui/glass-primitives.css`
- Shared styling when needed for consistency (`src/app/globals.css`, `src/app/dashboard/dashboard-glass.css`) — check every route that uses what you change
- New presentational components under `src/app/profile/` or `src/app/ui/`

## You MUST NOT
- Edit `src/lib/mock/**`, `src/lib/supabase/**`, any route handler (`route.ts`), `src/proxy.ts`, or `src/app/design-states/**`.
- Add network calls, environment variables, API keys, databases, auth providers, analytics or any third-party service.
- Add real or realistic-looking learner data, real questions, exam content or answer keys.
- Add, remove or rename routes or existing form field names, or change request/response shapes (the stubs and forms depend on them).
- Weaken or remove validation, accessibility semantics, or the zod schemas in `src/lib/**`.
- Modify `public/games/**` (sanitized game assets) or re-run `tools/sanitize-games.py`.
- Change the theme storage key `rad-recall-dashboard-theme` or the light/dark mechanism.
- Commit secrets. There should be none; if you see one, stop and report it.

## MUST preserve
- Authenticated pages' logo links to `/dashboard` (`<AccountThemeShell authenticated>`); public pages keep `/`.
- Light and dark themes, responsive layouts, keyboard focus handling, ARIA roles/labels.
- Disabled Intake Diagnostic (`/practice/intake` → 404) and disabled public signup messaging.
- All 41 original route files (see `ROUTE-INVENTORY.md`).

## Checks before handing back
`npm run typecheck && npm run lint && npm run build`, then walk `/design-states` in at least `learner`, `setup-incomplete`, `new-user`, `unconfirmed` and `unavailable`, in light and dark theme, at phone and desktop widths.

## Never
Deploy this repository, point it at Production, or treat the mock layer as deployable code.
