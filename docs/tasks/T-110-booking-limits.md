# T-110. Limits on bookings

| | |
|---|---|
| Phase | 1 |
| Specs | [11](../specs/11-delivery-and-quality.md), [07](../specs/07-player-web.md) |
| Depends on | T-104, T-107, T-109 |
| Unblocks | T-108 |
| Model | strong |
| Size | S |
| Branch | `feature/T-110-booking-limits` |

Today a script can keep every court taken for free, again and again. The owner brought these limits forward from T-305 on 2026-12-23, so they exist before the demo is public. Everything else stays in T-305.

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/booking/**`, except `booking/internal/terms/**` (T-301)
- `backend/src/test/java/com/courtbooking/booking/**`, except `booking/internal/terms/**` (T-301)
- `backend/src/main/java/com/courtbooking/shared/**` and its tests, only for the one place that gives the IP of the client
- `backend/src/main/java/com/courtbooking/identity/internal/HttpSessionManager.java`, only to use that place
- `backend/src/main/resources/application-dev.yml`, only to raise the limits per IP on a development machine
- `frontend/src/app/features/booking/**`
- `frontend/public/i18n/booking/**`
- `infra/tests/test-proxy-and-security.sh`
- `.claude/skills/verify/journeys/**` and your row in `.claude/skills/verify/SKILL.md`

## Do

1. The three limits of spec 11, *Limits on bookings*, in `createBooking`. All of them answer `RATE_LIMITED` and leave nothing behind: no booking, no payment, no order at the provider.
2. They hold with parallel requests too, on different courts and clubs. Any new lock is always taken in the same order as the others, and never while waiting for the provider.
3. The numbers are validated properties whose default values are those of the spec. Only the profile `dev` may raise them, and only those per IP: there, everything comes from one address.
4. One single place gives the IP of the client, from `request.getRemoteAddr()`, and T-101's limits use it too. The code never reads `X-Forwarded-For`, `Forwarded` or any similar header: T-109 configures which proxy is trusted.
5. The IP is never written in the database or in a log.
6. The message of spec 07 in `/reservar`, in both languages.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-11-05** A third live hold from the same email is rejected with `RATE_LIMITED`.
- **AC-11-08** The eleventh booking attempt from one IP within 10 minutes is rejected with `RATE_LIMITED`; another IP can still book, and the first one can again when the 10 minutes pass.
- **AC-11-09** An eleventh live hold from the same IP, with different emails, is rejected with `RATE_LIMITED`; when one of them is paid, expires or is cancelled, the next one is accepted.
- **AC-11-10** Requests that change `X-Forwarded-For` or `Forwarded` each time count as the same IP, directly and through the proxy.
- **AC-07-11** When a booking is rejected with `RATE_LIMITED`, the screen says why and what to do in both languages, and the slot and the typed details stay.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`, and the parallel tests of the limits 20 times in a row
- [ ] `cd frontend && npm run check`
- [ ] `infra/tests/test-proxy-and-security.sh`
- [ ] The verify skill: `clubs` and `payment` still pass, and the message is seen in the real screen
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- With AC-11-08 at its default value, AC-11-09 needs more than 10 minutes of the test clock or a higher value of attempts in that test: move the `Clock` and keep the holds alive, or set the property for that test only, and say which.
- The existing concurrency tests send 50 and more requests at once. They are 50 people: give each one its own address. Do not raise the limits for them or remove a request.
- A limit in memory starts again from zero when the application restarts. That risk is accepted (`docs/05-security.md`).
- Asking for the link of a booking again has no limit yet. It is not part of this task.
