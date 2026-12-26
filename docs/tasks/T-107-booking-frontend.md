# T-107. Booking, payment and cancellation screens

| | |
|---|---|
| Phase | 1 |
| Specs | [07](../specs/07-player-web.md) |
| Depends on | T-005 |
| Unblocks | T-108, T-110, T-111 |
| Model | strong |
| Size | L |
| Branch | `feature/T-107-booking-frontend` |

## Owns

You may create and edit only these paths:

- `frontend/src/app/features/booking/**`
- `frontend/public/i18n/booking/**`

## Do

1. `/reservar`, `/reserva/:reference/estado` and `/reserva/:reference`.
2. The token travels in the fragment and is sent in the header. Add to calendar and share by WhatsApp.
3. Work against the mock API, plus component tests for the states the mock does not give.

4. `/reservar` receives the slot as spec 07 says. T-105 builds the page that sends it, at the same time.
5. The token to manage a booking is never written in a query, in `returnUrl`, in the title or in a log. Spec 07 says where it is kept to come back from the checkout.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-07-02** The language changes in the middle of the form and the data stays.
- **AC-07-06** The return page opened by hand on an unpaid booking does not say it is confirmed.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Press the pay button twice quickly: only one request goes out.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- From 900 px, two centered columns (spec 07, *Details and payment*). The owner asked for it on 2026-12-23 and sees the screenshots before the merge.

- The same `Idempotency-Key` is used until the attempt ends. `PAYMENT_PROVIDER_UNAVAILABLE` ends it: the next try sends a new key (spec 03, "Repeated key later").
- Before paying there is no booking yet: `/reservar` works out the moment from the start of the slot and `cancellationDeadlineHours`. Once the booking exists, show the `refundableUntil` of the server, which is fixed.
