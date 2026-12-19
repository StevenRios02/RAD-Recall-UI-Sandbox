# UI-HANDOFF

How to take design work out of this sandbox and into the real RAD Recall application **safely**.

## Scope
Primary: `/profile` and `/profile/setup` plus the shared account shell. Everything else is context.

## What a design change may consist of
CSS, markup structure, presentational components, spacing, typography, iconography, and copy that does not alter meaning.
Behavior, validation, request shapes and the data layer belong to the real application and must not change here.

## Preserved behaviors checklist
- [ ] Authenticated logo → `/dashboard`; public logo → `/`
- [ ] Light and dark themes (`rad-recall-dashboard-theme`), OS-preference fallback
- [ ] Profile form fields: `firstName`, `lastName`, `expectedExamDate`; password form fields unchanged
- [ ] All state views: complete profile, setup (create / complete), email unconfirmed, unavailable, signed out redirect
- [ ] Mobile and desktop layouts; focus order; labels; `role="alert"` / `role="status"` messaging
- [ ] Practice, Mock Exam, Dashboard and Games still look consistent after shared-style changes

## Handing designs back
1. Make changes only in the files `AGENTS.md` allows. Run `typecheck`, `lint`, `build`.
2. Produce a **patch limited to those presentational files** (for example `git diff -- src/app/profile src/app/ui`) and review it by hand.
3. Apply it to the real application in a separate branch **by a person with access to that repository**, then run the real application's own tests, including authentication, RLS, grading, persistence and invitation tests.
4. **Never** copy `src/lib/mock`, `src/lib/supabase`, `src/proxy.ts`, `src/app/design-states` or any stub route handler. Never copy `package.json`/lockfile from here (it omits the real backend dependencies).
5. Do not use the sandbox's question placeholders or games in the product; the real games and question content are reviewed separately (`GAME-INTEGRATION.md`).

## Known gaps relative to the real application
- No real authentication, authorization, RLS, rate limiting or origin checks
- Placeholder question and exam content; generated 230-item exam
- `/practice/intake` is 404 (feature deferred); `/mock-exams/review` shows only "access unavailable"
- Email, invitation, recovery and registration flows only simulate success
- Games: the "Meet the Hand and Wrist" mapping is unresolved; four X-ray Positions games and Meet the Hand have no updated version
