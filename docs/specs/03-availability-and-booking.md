# Spec 03. Availability, holds and bookings

**Goal.** Show the truth about free slots and never sell one twice. This is the core of the product; it deserves the strongest model and a second reviewer.

## Availability

1. For a club and a **local** date, each active court has slots starting at the opening minute, every `slot_minutes`, while the slot ends at or before closing.
2. Status of each slot:
   - `PAST`: it already started.
   - `TAKEN`: overlaps a booking that occupies the court.
   - `HELD`: overlaps only a `PENDING_PAYMENT` whose hold is still valid.
   - `AVAILABLE`: everything else. That includes a hold that already ran out, even if the job has not cleaned it yet.
3. A manual booking or block may not line up with the slots. Any overlap makes the slot `TAKEN`.
4. `lastBookableDate` is today plus the club's window for the caller: guests or registered players.
5. Later dates can be seen but not booked. The interface explains why.
6. One query for the bookings of the day. The number of queries does not depend on the number of courts.

## Creating a booking

`createBooking`, in this order:

1. **Validate.** Court active and of that club; `startsAt` is exactly the start of one of its slots; it has not started; it has a price; it is inside the caller's window.
2. **Transaction A**
   1. Same `Idempotency-Key` already used? Return the first result. A different body with the same key is `CONFLICT`.
   2. Lock the court row: `SELECT … FOR NO KEY UPDATE`.
   3. Look for the `Idempotency-Key` again. A request with the same key may have finished while this one waited for the lock.
   4. Set to `EXPIRED` the holds of that court that overlap and already ran out.
   5. Insert the booking as `PENDING_PAYMENT` with `hold_expires_at = now + hold_minutes` and `refundable_until = starts_at − cancellation_deadline_hours`, and its payment as `CREATED`.
   6. If `booking_no_overlap` is violated: `SLOT_TAKEN`. If the key is violated, it was used for another court: `CONFLICT`.
3. **Outside any transaction:** ask the payment provider for the checkout (spec 04).
4. **Transaction B:** store the order id and the checkout URL. If the provider failed, set the booking to `EXPIRED` and answer `PAYMENT_PROVIDER_UNAVAILABLE`, so the slot is free again at once.

**Repeated key while the first request is still with the provider.** The booking exists but has no checkout URL yet. The second request waits for it outside any transaction, 30 seconds at most, and gives the same answer as the first, also if that is `PAYMENT_PROVIDER_UNAVAILABLE`. It never creates a second booking or a second order.

**Repeated key later.** The first answer is given again only while it is useful: the booking is confirmed (or later), or its hold is still valid. If the booking is `EXPIRED`, was cancelled before it was confirmed, or its hold ran out, the answer is `PAYMENT_PROVIDER_UNAVAILABLE`, even if the order appeared afterwards: nobody is sent to pay for a slot that is gone. After that error the client uses a new key.

**Every** write that occupies a court takes that same lock first: online, manual, series, blocks and late payments. The lock puts them in a queue, so each one can clean up, check and write without surprises. The constraint is the guarantee if someone forgets the lock. Neither replaces the other.

If the process dies between A and B, the hold simply runs out.

## After the payment

- `PaymentApproved` on `PENDING_PAYMENT` → `CONFIRMED`.
- `PaymentApproved` on `EXPIRED` (**late payment**) → lock the court, expire overdue holds, and look for an overlap. Slot free and not started: `CONFIRMED`. Otherwise it stays `EXPIRED` and a full refund is requested with reason `LATE_PAYMENT`. The player gets a specific email in both cases.
- `PaymentRejected` → `EXPIRED`, and the slot is free.
- Receiving the same event twice changes nothing.

Do not implement the late payment as "update and catch the constraint error": in PostgreSQL the failed statement breaks the whole transaction, and the refund would be lost with it.

## Guest access

`manageToken = base64url(HMAC-SHA256(APP_MANAGE_TOKEN_SECRET, booking.id))`. It is not stored: it can always be calculated again, for the idempotent answer and for each email. Compare it in constant time. A wrong or missing token gives the same `NOT_FOUND` as a wrong reference.

The email link is `/reserva/{reference}#{token}`. The token goes in the fragment so it does not reach server logs; the frontend sends it in `X-Manage-Token`.

`resendBookingLink` takes reference and email. If they match a booking, the link is emailed again. The answer is always 204, so it reveals nothing.

- At most 3 emails per hour for each booking. Above that the answer is still 204 and nothing is sent, so it reveals nothing.
- At most 20 requests per hour from each IP, whether they match or not. Above that, `RATE_LIMITED`.

**The link expires 30 days after the end of the match.** From then on its token is like a wrong one, and `resendBookingLink` answers 204 and sends nothing. The registered owner of the booking still sees it with the session.

## Cancellation

1. The player may cancel a `CONFIRMED` booking that has not started, or one in `PENDING_PAYMENT`.
   - Cancelling before paying leaves it `CANCELLED`, by the customer, and frees the slot at once. There is nothing to refund yet. If the money arrives afterwards, it goes back in full: the booking is not confirmed again.
   - The screen that offers it sends `unpaidOnly=true`. If the payment was approved a moment before, the answer is `CANCELLATION_NOT_ALLOWED` and nothing changes: nobody loses a deposit by cancelling something they believed unpaid.
2. At or before the `refundable_until` of the booking: full refund of the deposit. Later: cancelled without refund. The interface says which one applies **before** confirming. It was fixed when the booking was created: a later change of the rule of the club does not move it.
3. If the club cancels, the deposit is always refunded in full.
4. Cancelling and creating the refund are one transaction. Sending the refund to the provider comes later (spec 04).
5. Cancelling something already cancelled returns the booking as it is.

## Expired holds

Every 30 seconds, in batches with `FOR UPDATE SKIP LOCKED`.

## Real time

`streamAvailability` sends `availability-changed` with the local date after each committed change that occupies or frees a court. It carries no booking data; the client asks for availability again. A comment line every 20 seconds keeps the connection open. Emitters live in memory: one instance is enough for version 1 (ADR 0001).

## Acceptance criteria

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
- **AC-03-14** Given an open stream, when a booking on that club is confirmed, then an event arrives in under 2 seconds.

- **AC-03-15** Given a reference and an email that do not match, when asking for the link, then 204 and no email.
- **AC-03-16** Given a club that changes its cancellation deadline, then bookings created before keep the moment they were shown.
- **AC-03-17** Given 3 requests for the link of a booking within an hour, when asking again, then 204 and no email; an hour later it is sent again. Given 20 requests from one IP within an hour, whatever they ask for, then the next one is `RATE_LIMITED`, also with a forged `X-Forwarded-For`; another IP can still ask.
- **AC-03-18** Given a match that ended more than 30 days ago, then its token gives the same answer as a wrong one, and asking for the link answers 204 and sends nothing. The registered owner of the booking still sees it when logged in.
- **AC-03-19** Given a booking waiting for its payment, when the player cancels it, then it is `CANCELLED`, the slot is free at once and there is no refund; if the money arrives later, it is refunded in full and the booking stays `CANCELLED`.
- **AC-03-20** Given `unpaidOnly` and a payment that was approved just before, then `CANCELLATION_NOT_ALLOWED`, and the booking stays `CONFIRMED`. Cancelling and approving at the same moment never leave money without a booking or a refund.

## Out of scope

Booking several slots at once, moving a booking to another time (cancel and book again), choosing the duration.
