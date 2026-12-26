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
- `backend/src/main/java/com/courtbooking/{identity,notification,payment}/**`, their tests and `backend/src/main/resources/mail/**`, only for the terms of *Privacy*
- `frontend/public/i18n/home/**`, only the privacy page

## Do

1. Security headers, log masking, metrics, request size, and any limit of spec 11 that is still missing. Those on booking attempts and live holds are done in T-110.
2. Text with the character U+0000 is rejected with `VALIDATION_FAILED` in every operation: PostgreSQL does not store it and today it ends in 500.
3. The terms of spec 11, *Privacy*, for every kind of data, with the warning before deleting an account. The privacy page says the same terms in both languages.
4. Go through the OWASP Top 10 and write what was checked in the PR.

## Acceptance criteria

Each one has a test with its id in the name. The other points of *Do* have a test too.

- **AC-11-11** Each kind of data of the table in *Privacy* is deleted when its term passes and not before.
- **AC-11-12** An unused account gets one warning 30 days before; if the player logs in, it is kept; if not, it is deleted, and its bookings stay without personal data. Without a warning that was sent, nothing is deleted.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Check the deployed headers. Search the logs of a whole journey for emails, phones and tokens: there are none.
- [ ] The *Definition of done* in `AGENTS.md`
