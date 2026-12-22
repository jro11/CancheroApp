# T-206. Real-time availability

| | |
|---|---|
| Phase | 2 |
| Specs | [03](../specs/03-availability-and-booking.md), [07](../specs/07-player-web.md), [08](../specs/08-admin-web.md) |
| Depends on | T-203, T-204 |
| Unblocks | T-208 |
| Model | strong |
| Size | M |
| Branch | `feature/T-206-realtime` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/booking/internal/realtime/**`
- `backend/src/test/java/com/courtbooking/booking/internal/realtime/**`
- `frontend/src/app/core/realtime/**`
- `frontend/src/app/features/club/**`
- `frontend/src/app/features/admin/agenda/**`

## Do

1. SSE in the backend, after commit, with a heartbeat and cleaning of closed connections.
2. One frontend service used by the club page and the agenda. Reconnects and refreshes when the tab becomes visible.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-03-14** Given an open stream, when a booking on that club is confirmed, then an event arrives in under 2 seconds.
- **AC-07-04** Someone takes the selected slot: the page shows it without refreshing, and clears the selection.
- **AC-08-04** A new online booking appears in the open agenda without refreshing.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] `cd frontend && npm run check`
- [ ] Two windows: book in one and see it in the other. Then stop and start the backend: it recovers by itself.
- [ ] Open and close 200 connections: none stay in memory.
- [ ] The *Definition of done* in `AGENTS.md`
