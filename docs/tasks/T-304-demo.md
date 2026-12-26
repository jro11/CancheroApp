# T-304. Public demo

| | |
|---|---|
| Phase | 3 |
| Specs | [10](../specs/10-demo.md) |
| Depends on | T-113, T-208 |
| Unblocks | T-401, T-402 |
| Model | standard |
| Size | M |
| Branch | `feature/T-304-demo` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/demo/**`
- `backend/src/test/java/com/courtbooking/demo/**`
- `frontend/src/app/features/demo/**`
- `frontend/public/i18n/demo/**`
- `frontend/src/app/features/home/**` and `frontend/public/i18n/home/**`, only for the access to the demo
- `infra/**`, `docs/runbook.md` and `backend/src/main/java/com/courtbooking/seed/**` with its tests, only to remove what T-113 added

## Do

1. Template, `startDemo`, cleanup, limits.
2. Remove what T-113 added: the password of the proxy and the sample data in the demo environment. AC-10-07 and AC-10-08 go with them.
3. Demo bar, change of role, "Simular otra reserva".

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-10-01** From the home page to a populated agenda in one click and under 3 seconds.
- **AC-10-02** Two visitors at the same time do not see each other's changes.
- **AC-10-03** After expiring, no row of that club or its user is left.
- **AC-10-04** With the demo disabled, `startDemo` is 404 and the buttons do not exist.
- **AC-10-05** With the demo enabled, no email leaves and no request goes to Mercado Pago. A test proves it.
- **AC-10-06** The visitor can do the whole journey: book as a player, pay with the simulation, change role and see it in the agenda.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] `cd frontend && npm run check`
- [ ] Give the link to someone who does not know the project and watch without helping.
- [ ] The *Definition of done* in `AGENTS.md`
