# T-203. Agenda and manual bookings

| | |
|---|---|
| Phase | 2 |
| Specs | [01](../specs/01-identity.md), [06](../specs/06-club-operations.md) |
| Depends on | T-108 |
| Unblocks | T-206, T-207 |
| Model | strong |
| Size | M |
| Branch | `task/T-203-club-operations-backend` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/booking/internal/operations/**`
- `backend/src/test/java/com/courtbooking/booking/internal/operations/**`
- `backend/src/test/java/com/courtbooking/security/**`

## Do

1. The `admin-bookings` operations, except recurring ones.
2. Audit log for every action.
3. The isolation test that goes through **all** admin operations of the contract by itself, so new ones are covered without touching it.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-01-08** Given a member of club A, when calling any admin operation of club B, then 404. One parameterized test covers **every** admin operation in the contract.
- **AC-01-09** Given a STAFF member, when calling an operation marked `x-required-role: OWNER`, then 403.
- **AC-06-01** Given a player paying for a slot, when staff add a manual booking there, then `SLOT_TAKEN`.
- **AC-06-02** Given a booking from 23:30 to 01:00, then it appears in the agenda of the day it starts.
- **AC-06-05** Given a future booking, when marking it as no-show, then `INVALID_STATUS_TRANSITION`.
- **AC-06-07** Given an action by staff, then `audit_log` has who, what and when.
- **AC-06-08** Given a paid booking cancelled by the club 1 hour before, then it is refunded in full.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Remove the `ClubAccess` check from one operation: the isolation test fails. Put it back.
- [ ] The *Definition of done* in `AGENTS.md`
