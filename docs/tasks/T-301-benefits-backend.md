# T-301. Benefits for players: backend

| | |
|---|---|
| Phase | 3 |
| Specs | [09](../specs/09-player-benefits.md) |
| Depends on | T-208 |
| Unblocks | T-401, T-402 |
| Model | standard |
| Size | M |
| Branch | `feature/T-301-benefits-backend` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/player/**`
- `backend/src/test/java/com/courtbooking/player/**`
- `backend/src/main/java/com/courtbooking/booking/internal/terms/**`
- `backend/src/test/java/com/courtbooking/booking/internal/terms/**`

## Do

1. My bookings, favourites, alerts and the reduced deposit.
2. Attach guest bookings when the email is verified.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-09-01** Given 5 completed bookings and no no-show, then availability and booking use the reduced deposit.
- **AC-09-02** Given the same with a no-show 30 days ago, then the normal deposit.
- **AC-09-03** Given the option turned off, then everyone has the normal deposit.
- **AC-09-04** Given a guest booking and an account with that email not verified, then it is not in "My bookings"; after verifying, it is.
- **AC-09-05** Given 3 people with an alert, when the booking is cancelled, then 3 emails, one each, also if the slot is freed again.
- **AC-09-06** Given a hold that expires, then alerts are sent as with a cancellation.
- **AC-09-07** A user cannot see or delete someone else's alerts or bookings.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] The *Definition of done* in `AGENTS.md`
