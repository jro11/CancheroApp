# T-001. Repository, tools and CI

| | |
|---|---|
| Phase | 0 |
| Specs | [11](../specs/11-delivery-and-quality.md) |
| Depends on | nothing |
| Unblocks | T-002, T-003 |
| Model | strong |
| Size | M |
| Branch | `feature/T-001-repo-setup` |

## Owns

You may create and edit only these paths:

- Everything except `docs/**`

## Do

1. Create the folders of `docs/02-architecture.md`, `.gitignore`, `.editorconfig`, `.env.example`. In the README, fill in only the section "Run it locally", with the commands of `AGENTS.md`. The owner wrote the rest: do not change it.
2. Look up the latest patch of each version in the stack table and pin it. Generate `backend/` with the Maven wrapper and `frontend/` with the Angular CLI.
3. Add **every** dependency of the stack table now, so later tasks do not touch `pom.xml` or `package.json`. Include Bucket4j, WireMock, Testcontainers, ArchUnit, Mailpit's SMTP settings, Prism and ng-openapi-gen.
4. `compose.yml` with PostgreSQL 18 and Mailpit. Ports come from `.env`, so several worktrees can run at once.
5. Code generation from `docs/contracts/openapi.yaml` in both builds. Generated code is not committed. Try the generator with Spring Boot 4 early: it is the part with most risk.
6. npm scripts: `start`, `start:mock`, `api:generate`, `check`, `i18n:check` (compares the keys of es and en).
7. `scripts/worktree-setup.sh`: prepares a fresh worktree (`.env` with free ports, `npm ci`, code generation). Orca runs it when it creates one.
8. GitHub Actions with the jobs `contract`, `backend`, `frontend` and `security` of spec 11.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-02** A change in `openapi.yaml` that the code does not follow breaks the build.
- **AC-11-03** A missing translation breaks the build.

## Verify

Run it and paste the result in the pull request.

- [ ] Clone into an empty folder and follow the README from start to finish.
- [ ] Rename a field in `openapi.yaml`: both builds fail. Undo it.
- [ ] Delete one key from an English file: `npm run check` fails. Undo it.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- If the OpenAPI generator does not work with Spring Boot 4, stop and tell the orchestrator with the exact error. Do not write the interfaces by hand on your own.
