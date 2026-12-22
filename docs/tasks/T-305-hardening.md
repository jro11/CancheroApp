# T-305. Hardening and observability

| | |
|---|---|
| Phase | 3 |
| Specs | [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-109, T-208 |
| Unblocks | T-401, T-402 |
| Model | strong |
| Size | M |
| Branch | `feature/T-305-hardening` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/shared/**`
- `backend/src/test/java/com/courtbooking/shared/**`
- `backend/src/main/java/com/courtbooking/booking/**`, except `booking/internal/terms/**` (T-301)
- `backend/src/test/java/com/courtbooking/booking/**`, except `booking/internal/terms/**` (T-301)
- `infra/Caddyfile`

## Do

1. Limits (those on live holds and booking attempts live in `booking`), security headers, log masking, metrics, request size.
2. Text with the character U+0000 is rejected with `VALIDATION_FAILED` in every operation: PostgreSQL does not store it and today it ends in 500.
3. Personal data removed from bookings older than 24 months.
4. Go through the OWASP Top 10 and write what was checked in the PR.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-05** A third live hold from the same email is rejected with `RATE_LIMITED`.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Check the deployed headers. Search the logs of a whole journey for emails, phones and tokens: there are none.
- [ ] The *Definition of done* in `AGENTS.md`
