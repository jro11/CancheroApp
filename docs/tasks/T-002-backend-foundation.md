# T-002. Backend foundations

| | |
|---|---|
| Phase | 0 |
| Specs | [01](../specs/01-identity.md), [02](../specs/02-clubs.md), [03](../specs/03-availability-and-booking.md) |
| Depends on | T-001 |
| Unblocks | T-004 |
| Model | strong |
| Size | L |
| Branch | `feature/T-002-backend-foundation` |

## Owns

You may create and edit only these paths:

- `backend/**`

## Do

1. Copy `docs/contracts/schema.sql` as `V1__initial_schema.sql`, and the Spring Session tables as `V2`.
2. Create every type of `docs/contracts/module-api.md`. Real implementations for `shared`, `CourtLock`, `Outbox.enqueue`, `AuditLog`, `ClubDirectory`, `ClubLabels` and `ClubAccess`. The rest gets implementations that throw `UnsupportedOperationException`.
3. JPA entities for the whole schema, each in the `internal` package of its module.
4. `ApiException`, the only error handler (problem+json, field errors, request id) and the translation of `booking_no_overlap` to `SLOT_TAKEN`.
5. `SecurityConfig`: session, CSRF for a single-page app, public and private routes, exceptions for webhooks.
6. Configuration with validated `@ConfigurationProperties`. Startup fails if something required is missing. `application.yml` has no default for secrets such as `APP_MANAGE_TOKEN_SECRET`: the values for development live only in the `dev` profile, which `./mvnw spring-boot:run` uses.
7. Test base: one shared PostgreSQL container, a mutable `Clock`, data builders. ArchUnit rules of `docs/02-architecture.md`.
8. `getClub` and `listClubs` working, as an example for the others to copy.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-01-07** Given a `POST` without the CSRF header, then 403 and nothing changes.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] A test inserts a price rule with a court of another club and the database rejects it.
- [ ] `curl localhost:8080/api/v1/clubs` answers.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Later tasks copy the style of this one. Prefer clear over clever.
