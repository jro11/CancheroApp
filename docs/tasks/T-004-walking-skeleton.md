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

## Do

1. Seed of spec 02 with the `dev` profile, repeatable.
2. `/clubes` shows the seeded clubs with real data from the backend.
3. Playwright starts the whole app and tests `/clubes` in both languages, on phone and desktop. Add the `e2e` job to CI.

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
