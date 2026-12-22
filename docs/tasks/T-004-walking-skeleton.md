# T-004. First complete slice

| | |
|---|---|
| Phase | 0 |
| Specs | [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-002, T-003 |
| Unblocks | T-101, T-102, T-103, T-105, T-106, T-107, T-109 |
| Model | strong |
| Size | S |
| Branch | `feature/T-004-walking-skeleton` |

## Owns

You may create and edit only these paths:

- `e2e/**`
- `backend/src/main/java/com/courtbooking/seed/**`
- `backend/src/test/java/com/courtbooking/seed/**`
- `compose.yml`
- `.github/workflows/ci.yml`
- `frontend/src/app/features/club/**`
- `frontend/public/i18n/club/**`
- `frontend/public/i18n/common/**`, only the text `ui.dateStrip.outsideWindow`
- `README.md`, only the section about running it locally

## Do

1. Seed of spec 02 with the `dev` profile, repeatable.
2. `/clubes` shows the seeded clubs with real data from the backend.
3. Playwright starts the whole app and tests `/clubes` in both languages, on phone and desktop. Add the `e2e` job to CI.
4. A Playwright test keeps `/auth/session` pending and checks that `/clubes` is shown anyway. The unit test of T-003 uses a copy of the startup code, so it would not notice a change in `app.config.ts`.
5. The backend job of CI failed twice because Maven Central answered 429. Find out why the cache did not avoid the downloads, and fix it.
6. The days outside the booking window say "Sin abrir", which reads as "the club is closed". Use "Aún no" and "Not yet".

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-01** `git clone`, `docker compose up -d` and two commands give a working app with data. Tested on a clean machine.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd e2e && npx playwright test`
- [ ] CI is green on GitHub, not only on your machine.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- The page is provisional; T-105 designs it. What matters is that the whole path works.
