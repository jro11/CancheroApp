# T-302. Benefits for players: screens

| | |
|---|---|
| Phase | 3 |
| Specs | [07](../specs/07-player-web.md), [09](../specs/09-player-benefits.md) |
| Depends on | T-208 |
| Unblocks | T-401, T-402 |
| Model | standard |
| Size | M |
| Branch | `feature/T-302-benefits-frontend` |

## Owns

You may create and edit only these paths:

- `frontend/src/app/features/account/**`
- `frontend/src/app/features/club/**`
- `frontend/src/app/features/booking/**`
- `frontend/public/i18n/account/**`
- `frontend/public/i18n/club/**`
- `frontend/public/i18n/booking/**`

## Do

1. Account area: bookings, book again, favourites, alerts, profile.
2. The invitations and the "Avisame" button, where the spec says.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-07-08** Loading, empty, error and success of each screen have a component test.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] A guest is never interrupted by a dialog.
- [ ] The *Definition of done* in `AGENTS.md`
