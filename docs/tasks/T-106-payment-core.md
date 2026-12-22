# T-106. Payments with the fake provider

| | |
|---|---|
| Phase | 1 |
| Specs | [04](../specs/04-payments.md) |
| Depends on | T-004 |
| Unblocks | T-108 |
| Model | strong |
| Size | L |
| Branch | `feature/T-106-payment-core` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/payment/**`
- `backend/src/test/java/com/courtbooking/payment/**`
- `frontend/src/app/features/dev-checkout/**`
- `frontend/public/i18n/dev-checkout/**`

## Do

1. `Payments`, `PaymentGateway`, `PaymentProcessor`, reconciliation and refunds.
2. Fake adapter with configurable failures, delays and repetitions, `resolveFakePayment` and the page `/dev/checkout/:orderId`.
3. A contract test suite that any adapter must pass.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-04-01** Given the same valid notification 5 times, also in parallel, then one confirmation and one email.
- **AC-04-03** Given a body that says "processed" and an order that is `created` at the provider, then the booking is not confirmed.
- **AC-04-04** Given the notification never arrives, then the job confirms the booking.
- **AC-04-05** Given an approved payment of a different amount, then it is refunded and the booking is not confirmed.
- **AC-04-06** Given the provider fails twice when refunding, then the third attempt succeeds with the same idempotency key.
- **AC-04-07** Given notifications in the wrong order (`processed`, then `created`), then the payment stays `PAID`.
- **AC-04-08** Given `prod` with the fake provider and the demo disabled, then the application does not start.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Test what happens if the process dies between asking for the refund and saving the answer: it is not refunded twice.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Test your events with a test listener; `booking` is built at the same time.
