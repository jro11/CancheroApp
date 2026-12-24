# AGENTS.md

Rules for every coding agent in this repository, whatever the tool or model. `CLAUDE.md` and `GEMINI.md` only point here. If something here conflicts with your task file, stop and ask the orchestrator.

## What we are building

A multi-club court booking product for Argentina (padel, 5-a-side football, tennis). A player picks a slot, pays a deposit with Mercado Pago and gets a confirmation. The club sees its day in an admin panel. Two courts can never be double-booked.

## Read before you write code

1. Your task file: `docs/tasks/T-xxx.md`.
2. The spec it names: `docs/specs/`.
3. `docs/contracts/openapi.yaml` and `docs/contracts/schema.sql` for the parts you touch.
4. `docs/02-architecture.md`, plus `docs/04-design-system.md` if you touch the UI.
5. `docs/05-security.md` if you touch accounts, permissions, money, personal data or a public endpoint.

Do not read every document. Your task lists what you need.

**Library versions are newer than your training data** (Spring Boot 4, Angular 22). Look the API up in current docs (Context7 MCP or the official site) before you use it. Do not guess and do not downgrade a library to match what you remember.

## Boundaries

- Edit only the paths listed under **Owns** in your task. Need something else changed? Ask the orchestrator.
- These files belong to the orchestrator: `docs/**`, `AGENTS.md`, `pom.xml`, `package.json`, lock files, `app.routes.ts`, `SecurityConfig.java`, `application*.yml`, `.github/**`, `.claude/skills/**`. A task may grant an exception by listing the path.
- Never edit a Flyway migration that is already on `develop` or `main`. New ones are named `V<yyyyMMddHHmm>__description.sql`.
- Never edit generated code: `backend/target/generated-sources`, `frontend/src/app/api`.
- Never commit secrets. New configuration goes to `.env.example` with a dummy value.
- Never weaken, skip or delete a test to make the build pass.
- Do not add a dependency on your own. Ask, with the reason.

## Language

- Code, comments, commits, docs, logs: **English**.
- Every text a user can see: **Spanish (`es`, default) and English (`en`)**, through translation files. No literal text in templates, components or Java code.
- Spanish is Argentine, with *vos*: "Elegí un horario", not "Elige" or "Seleccione". Use the glossary in `docs/04-design-system.md`.
- The backend returns error **codes**, never user-facing sentences. The only texts the backend writes are the emails and the title of the checkout, in the booking's locale and from translation files.

## Backend rules (`backend/`)

- Java 25, Spring Boot 4, Maven wrapper. Package by feature: `com.courtbooking.<feature>`.
- Controllers implement the interfaces generated from `openapi.yaml`. They map and delegate; no business logic.
- A feature may call another feature only through its public service interface, never its repository or entities. ArchUnit enforces it.
- Constructor injection, records for DTOs and value objects, no Lombok, no field injection.
- Money is `long` cents. Never `double` or `float`.
- Time: inject `Clock`. Never call `Instant.now()` or `LocalDate.now()` without it. Store UTC; convert with the club's time zone.
- Every admin query filters by `clubId`, and access is checked before anything is loaded. A club the caller does not belong to is `404`, not `403`.
- No HTTP call to a third party inside a database transaction.
- Throw `ApiException(ErrorCode)`; one handler turns it into problem+json.
- Database errors are not a flow-control shortcut, with one exception: `booking_no_overlap` becomes `SLOT_TAKEN`.

## Frontend rules (`frontend/`)

- Angular 22: standalone components, signals, `@if`/`@for`, `inject()`, OnPush, zoneless. No NgModules, no `BehaviorSubject` for component state.
- Signal Forms for forms. Lazy-loaded routes per feature.
- HTTP only through the generated client in `src/app/api`. Regenerate with `npm run api:generate`.
- Use `shared/ui` components and design tokens. No hex colors, no new font sizes, no arbitrary spacing in features.
- Every view that loads data has four designed states: loading (skeleton), empty, error with retry, success.
- Translations live in `public/i18n/<scope>/<lang>.json`, one scope per feature. Add both languages in the same commit; CI compares the keys.
- Dates and times are shown in the **club's** time zone, never the browser's.
- Accessibility is part of the feature: real buttons and labels, visible focus, keyboard use, WCAG AA contrast.

## Tests

- Write the tests listed in your task. Each acceptance criterion in the spec (`AC-…`) maps to at least one test, and the test name contains the AC id.
- Backend: JUnit 5. Anything touching the database runs on real PostgreSQL through Testcontainers, never H2.
- Frontend: Vitest for logic and components, Playwright for journeys.
- No `Thread.sleep` or fixed waits. Control time with the `Clock`, or wait for a condition.
- While working, run the tests for what you changed. Run the full suite once at the end. Do not re-run passing tests, unless your task asks for repeated runs (concurrency, payments, end-to-end).

## Verify before you say it is done

Tests are not enough: use the application. Whatever your tool or model, open `.claude/skills/verify/SKILL.md` and follow it before you report a task as done. It starts the database, the backend and the frontend of your worktree, walks through the journey in a real browser at 390 and 1280 px in Spanish and English, and stops everything.

- A task with a screen adds or updates the journey of its feature in `.claude/skills/verify/journeys/`, and its row in `SKILL.md`. Every task may do that, although it is not under **Owns**. The rest of the skill belongs to the orchestrator.
- A task without a screen runs the journeys that use what it changed.
- Put the evidence in the pull request, as the skill explains. Without it, the task is not done.

## Commands

| What | Command |
|---|---|
| Database and mail catcher | `docker compose up -d` |
| Backend checks | `cd backend && ./mvnw verify` |
| Run the backend | `cd backend && ./mvnw spring-boot:run` |
| Frontend checks | `cd frontend && npm run check` (lint, i18n keys, unit tests, build) |
| Run the frontend | `cd frontend && npm start` |
| Frontend against the mock API | `cd frontend && npm run start:mock` |
| End-to-end tests | `cd e2e && npx playwright test` |
| Start, walk through and stop the whole app | `.claude/skills/verify/SKILL.md` |

Several agents work at once in separate worktrees. Backend tests bring their own containers on random ports. To run the app itself, set the ports in your worktree's `.env` (see `.env.example`) so you do not take someone else's.

## Git

We use Gitflow:

| Branch | Starts from | Merged into | For |
|---|---|---|---|
| `main` | | | What is released. Each release has a tag, `vX.Y.Z` |
| `develop` | | | Where the work comes together. Always green, ready for the next release |
| `feature/T-xxx-short-name` | `develop` | `develop` | One task |
| `docs/…`, `chore/…` | `develop` | `develop` | Documents and tools, by the orchestrator |
| `release/X.Y.Z` | `develop` | `main`, then back into `develop` | Final fixes of a release. No new features |
| `hotfix/short-name` | `main` | `main`, then back into `develop` | An urgent fix of what is released |

- Everything reaches `develop` and `main` through a pull request with green CI, joined with a merge commit. The owner merges.
- Open the pull request of a task against `develop`: `gh pr create --base develop`.
- Small commits, Conventional Commits: `feat(booking): expire unpaid holds`.
- Rebase on `develop` before handing over. Never push to `develop` or `main`, never force-push a shared branch.

## Definition of done

- [ ] Every acceptance criterion in the task works, and I ran it, not only compiled it.
- [ ] `./mvnw verify` and/or `npm run check` pass.
- [ ] I followed `.claude/skills/verify/SKILL.md`, and its evidence is in the pull request.
- [ ] No TODO, no commented-out code, no console noise.
- [ ] Both languages are complete.
- [ ] Only files under **Owns** changed.
- [ ] The pull request says: what changed, how I verified it (commands and results), decisions I took and why, and what a reviewer should look at first.

If you cannot finish, report it as it is: what works, what does not, and what blocked you. An honest partial result is useful; a false "done" costs a day.
