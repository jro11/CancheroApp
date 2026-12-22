# T-104. Availability, holds and bookings

| | |
|---|---|
| Phase | 1 |
| Specs | [03](../specs/03-availability-and-booking.md) |
| Depends on | T-103 |
| Unblocks | T-108 |
| Model | strong |
| Size | L |
| Branch | `feature/T-104-booking-core` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/booking/**`
- `backend/src/test/java/com/courtbooking/booking/**`
- `backend/src/main/resources/i18n/booking_es.properties`, `booking_en.properties`: the title of the checkout
- `backend/src/main/resources/db/migration/V202612222100__booking_refundable_until.sql`: the column and the check of `docs/contracts/schema.sql`. Existing `ONLINE` bookings get the value from the rule of their club
- `backend/src/test/java/com/courtbooking/testing/TestData.java` and `persistence/EntityMappingTest.java`, only to fill the new column
- `backend/src/test/java/com/courtbooking/payment/internal/NotificationRetryTest.java`, only the test whose approval listener now exists

## Do

1. `getAvailability`, `createBooking`, `getBooking`, `cancelBooking`, `resendBookingLink`.
2. Exactly the two transactions of the spec, with the provider call between them.
3. Reactions to the payment events, including the late payment. Jobs that expire holds and complete bookings.
4. `PlayerTerms` in `booking/internal/terms`, with the window for guests and registered players. The reduced deposit is for T-301.
5. One place for allowed status changes, with a test for each combination.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-02-04** Given a price change, then bookings created before keep price and deposit.
- **AC-02-07** Given a court is deactivated, then players no longer see it and its future bookings remain in the agenda.
- **AC-03-01** Given 50 simultaneous requests for the same slot, then exactly one 201, 49 `SLOT_TAKEN` and one booking in the database. It runs on real PostgreSQL, 10 rounds, in CI.
- **AC-03-02** Given bookings 18:00–19:30 and 19:30–21:00 on the same court, then both are accepted.
- **AC-03-03** Given a block 19:00–20:00, then the slots 18:00–19:30 and 19:30–21:00 are `TAKEN`.
- **AC-03-04** Given a hold that ran out and the job has not run, when another player books the slot, then it works.
- **AC-03-05** Given a late payment and a free slot, then the booking is `CONFIRMED`.
- **AC-03-06** Given a late payment and a slot taken by someone else, then the first stays `EXPIRED`, a full refund exists and the second booking is intact.
- **AC-03-07** Given the same `Idempotency-Key` twice, also at the same time, then one booking and two equal answers.
- **AC-03-08** Given the provider is down, then `PAYMENT_PROVIDER_UNAVAILABLE` and the slot is available immediately.
- **AC-03-09** Given a guest with a 7-day window, when booking day 8, then `OUTSIDE_BOOKING_WINDOW`; a registered player with 14 days succeeds.
- **AC-03-10** Given a `startsAt` that is not a slot start, then `SLOT_NOT_BOOKABLE`.
- **AC-03-11** Given 25 hours before the start and a 24 h deadline, when cancelling, then a full refund; with 23 hours, none.
- **AC-03-12** Given a wrong token, then the same response as for a reference that does not exist.
- **AC-03-13** Given a server in UTC and a club in Córdoba, when it is 22:30 local, then "today" is the local date.
- **AC-03-15** Given a reference and an email that do not match, when asking for the link, then 204 and no email.
- **AC-03-16** Given a club that changes its cancellation deadline, then bookings created before keep the moment they were shown.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Run the concurrency test 20 times in a row: `./mvnw test -Dtest='*Concurrency*' -Dsurefire.rerunFailingTestsCount=0`.
- [ ] Remove the lock and run it again: it still sells one slot, thanks to the constraint. Put it back.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Use a test double for `Payments`; T-106 builds the real one at the same time.
- The most important task of the project. A different agent reviews it with the spec in hand.
