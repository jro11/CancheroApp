# T-112. Fixes of the review, and the link of a booking

| | |
|---|---|
| Phase | 1 |
| Specs | [03](../specs/03-availability-and-booking.md), [04](../specs/04-payments.md), [11](../specs/11-delivery-and-quality.md) |
| Depends on | T-002, T-104, T-106 |
| Unblocks | T-110 |
| Model | strong |
| Size | M |
| Branch | `feature/T-112-review-fixes` |

`/code-review high` on T-002, T-104 and T-106 found these errors, and the orchestrator reproduced them. The owner approved correcting them on 2026-12-23. **Each fix has a test that fails without it**: see it fail first, and paste that in the pull request.

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/booking/**` and its tests, except `booking/internal/terms/**` (T-301)
- `backend/src/main/java/com/courtbooking/payment/**` and its tests
- `backend/src/main/java/com/courtbooking/shared/**` and its tests
- `backend/src/main/java/com/courtbooking/identity/internal/HttpSessionManager.java`, only to use the one place that gives the IP
- `backend/src/test/resources/application-test.yml`, only for the switch of point 2
- `backend/src/main/resources/application-dev.yml`, only to raise the limit per IP on a development machine
- `backend/pom.xml`, only the scope of `org.postgresql:postgresql`, if point 1 needs its classes to compile
- `frontend/src/app/features/dev-checkout/**` and `frontend/public/i18n/dev-checkout/**`

## Do

1. **A taken slot can end in a 500.** `ApiExceptionHandler.isBookingOverlap` looks for `"booking_no_overlap"` in the text of the error, and PostgreSQL in Spanish writes «booking_no_overlap». Read the name of the constraint from the error object of PostgreSQL (`ServerErrorMessage.getConstraint()`), never from the text.
2. **Payment tests can fail at random.** `BookingJobs` cannot be turned off and runs behind them: after 30 seconds it expired the booking of a test. Give it a switch like `app.payments.jobs.enabled`, off in the tests, except in the one that checks the job.
3. **A failed refund has a completion date.** `getBooking` returns `completedAt` with `FAILED`. It is only for `SUCCEEDED`.
4. **The simulator can say "rejected" about an approved payment.** Approving an order and then rejecting it answers 204 and shows the button that was pressed. An order that already ended in another way answers `CONFLICT`, and the page says so. Repeating the same outcome is still 204.
5. **`PaymentGatewayContractTest` reads the clock of the machine** (`Instant.now()`). Use the clock of the test.
6. The limits on asking for the link of a booking (spec 03, *Guest access*). The IP comes from one single place, `request.getRemoteAddr()`, that T-101's limits use too; T-110 will use it next. The code never reads `X-Forwarded-For` or `Forwarded`, and the IP is never written in the database or in a log.
7. The link of a booking expires (spec 03, *Guest access*).

## Acceptance criteria

Each one has a test with its id in the name. Points 1 to 5 have a test each, without an id.

- **AC-03-17** Given 3 requests for the link of a booking within an hour, when asking again, then 204 and no email; an hour later it is sent again. Given 20 requests from one IP within an hour, whatever they ask for, then the next one is `RATE_LIMITED`, also with a forged `X-Forwarded-For`; another IP can still ask.
- **AC-03-18** Given a match that ended more than 30 days ago, then its token gives the same answer as a wrong one, and asking for the link answers 204 and sends nothing. The registered owner of the booking still sees it when logged in.

## Verify

Run it and paste the result in the pull request.

- [ ] For each point, the test failing without the fix and passing with it
- [ ] `cd backend && ./mvnw verify`, and the concurrency and payment tests 5 times in a row
- [ ] `cd frontend && npm run check`
- [ ] The verify skill: `clubs` and `payment` still pass
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Asking for the link with a reference and an email that do not match counts for the IP, not for the booking.
- The limits hold with parallel requests too. `AuthRateLimiter` in `identity` shows how the others are made.
- The numbers are validated properties whose default values are those of the spec. Only the profile `dev` may raise them, and only the one per IP.
