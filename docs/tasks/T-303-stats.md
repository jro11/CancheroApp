# T-303. Statistics

| | |
|---|---|
| Phase | 3 |
| Specs | [06](../specs/06-club-operations.md), [08](../specs/08-admin-web.md) |
| Depends on | T-208 |
| Unblocks | T-401, T-402 |
| Model | standard |
| Size | M |
| Branch | `feature/T-303-stats` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/stats/**`
- `backend/src/test/java/com/courtbooking/stats/**`
- `frontend/src/app/features/admin/stats/**`
- `frontend/public/i18n/admin-stats/**`

## Do

1. SQL in the club's time zone, and the screen with a table for each chart.
2. Charts in SVG, without a library, unless the orchestrator accepts one.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-06-06** Given a day with known data, then occupancy equals the value calculated by hand in the test.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] `cd frontend && npm run check`
- [ ] Compare the numbers of the seeded club with a query by hand.
- [ ] The *Definition of done* in `AGENTS.md`
