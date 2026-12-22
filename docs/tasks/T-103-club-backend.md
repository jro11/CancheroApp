# T-103. Club settings and prices

| | |
|---|---|
| Phase | 1 |
| Specs | [02](../specs/02-clubs.md) |
| Depends on | T-004 |
| Unblocks | T-104 |
| Model | standard |
| Size | M |
| Branch | `feature/T-103-club-backend` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/club/**`
- `backend/src/test/java/com/courtbooking/club/**`

## Do

1. All `admin-club` operations.
2. `SlotCatalog`: slots of a day, price and deposit. Pure functions, easy to test.
3. Run `docs/contracts/pricing-cases.json` as a parameterized test.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-02-01** Given a general rule and one with higher priority for Friday from 18:00, when asking for the price of Friday 19:30, then it is the second one.
- **AC-02-02** Given two rules with the same priority, one for the court and one general, then the court's one wins.
- **AC-02-03** Given a price of 32,050.00 and 30 %, then the deposit is 9,615.00; given 32,051.00, then 9,616.00.
- **AC-02-05** Given the only owner, when removing them, then `LAST_OWNER`.
- **AC-02-06** Given a court of club A, when used in a price rule of club B, then it is rejected.
- **AC-02-08** Given a closing time of 01:30, then a slot from 00:00 to 01:30 belongs to the previous day and uses that day's price.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Add a rule with `curl` and see the new price in `slots`.
- [ ] The *Definition of done* in `AGENTS.md`
