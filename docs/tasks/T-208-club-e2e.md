# T-208. Complete journey of a club

| | |
|---|---|
| Phase | 2 |
| Specs | [06](../specs/06-club-operations.md), [08](../specs/08-admin-web.md) |
| Depends on | T-201, T-202, T-205, T-206, T-207 |
| Unblocks | T-301, T-302, T-303, T-304, T-305 |
| Model | strong |
| Size | M |
| Branch | `feature/T-208-club-e2e` |

## Owns

You may create and edit only these paths:

- `e2e/tests/club/**`

## Do

1. Playwright: an owner sets up a club from nothing, a player books, staff see it, mark the no-show, and cancel another with a refund.
2. STAFF permissions. Email received in Mailpit.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-08-03** STAFF does not see statistics or team, and settings are read-only.

## Verify

Run it and paste the result in the pull request.

- [ ] The suite passes 5 times in a row in CI, without automatic retries.
- [ ] The *Definition of done* in `AGENTS.md`
