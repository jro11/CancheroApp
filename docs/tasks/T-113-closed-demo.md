# T-113. Demo behind a password

| | |
|---|---|
| Phase | 1 |
| Specs | [10](../specs/10-demo.md), [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-109 |
| Unblocks | T-304 |
| Model | strong |
| Size | S |
| Branch | `feature/T-113-closed-demo` |

Until T-304, the demo has no private club for each visitor. The owner decided on 2026-12-23 that it can be deployed before, with the sample data and the whole site behind a password. **T-304 removes both.** Nothing is deployed in this task: it is proved with Docker on the local machine, like T-109.

## Owns

You may create and edit only these paths:

- `infra/**`
- `docs/runbook.md`
- `.github/workflows/deploy.yml`, only if the smoke test needs it
- `backend/src/main/java/com/courtbooking/seed/**` and `backend/src/test/java/com/courtbooking/seed/**`

## Do

1. The sample data of `seed` also loads with `APP_DEMO_ENABLED=true`. With `prod` and the demo disabled it never loads, whatever else is configured.
2. The proxy asks for a user and a password for the whole site, pages and API, when the demo is enabled. The server's `.env` keeps only the bcrypt hash; the password itself is nowhere in the repository, the images or the logs. The runbook says how to make it and how to change it.
3. Only `/actuator/health/**` stays open: the deployment and the monitor use it, and it shows nothing but the state.
4. A deployment with the demo enabled and without that password stops before changing anything.
5. The proxy does not pass the password on to the backend.
6. A deployment stops before changing anything if a secret of the `.env` still has its example value (`change-me…`). Today the example of `APP_MANAGE_TOKEN_SECRET` is long enough to be accepted, and it is public in this repository: with it, anyone could sign the link of any booking. The message names the variable, never its value.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-10-07** Without the password, every page, file and operation of the API of the demo answers 401; with it, the journey of a player works, also in Playwright. The health check answers without it.
- **AC-10-08** With the demo enabled, the clubs and accounts of the sample data are there after the first start, and a second start does not repeat them. With `prod` and the demo disabled there is none.
- **AC-11-13** Given a server's `.env` where any secret keeps its example value, then the deployment stops, names the variable, and what was running stays as it was.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] The scripts of `infra/tests`, the ones of T-109 included
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- A bcrypt hash has `$` signs, and Docker Compose and the shell expand them. Prove it with a real hash through the same path as in the server.
- Mercado Pago cannot reach a demo behind a password. T-201 uses a tunnel to test its webhook.
