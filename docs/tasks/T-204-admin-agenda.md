# T-204. Agenda and bookings screens

| | |
|---|---|
| Phase | 2 |
| Specs | [08](../specs/08-admin-web.md) |
| Depends on | T-108 |
| Unblocks | T-206 |
| Model | strong |
| Size | L |
| Branch | `feature/T-204-admin-agenda` |

## Owns

You may create and edit only these paths:

- `frontend/src/app/features/admin/agenda/**`
- `frontend/src/app/features/admin/bookings/**`
- `frontend/public/i18n/admin-agenda/**`
- `frontend/public/i18n/admin-bookings/**`

## Do

1. Agenda for desktop, tablet and phone, new booking, side panel with actions.
2. Table of bookings with filters in the URL.
3. Work against the mock API until T-203 is merged; then test with the real one.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-08-01** From the agenda, a manual booking takes at most 3 interactions besides typing the name.
- **AC-08-02** Booking an hour that a player took a moment ago shows the clash, and the form keeps the data.
- **AC-08-07** The agenda can be used with the keyboard, and a screen reader says court, hour, name and state of each booking.
- **AC-08-08** With 8 courts and 80 bookings, the agenda renders in under 200 ms on a mid-range laptop.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Screenshots with an empty, normal and full day.
- [ ] The *Definition of done* in `AGENTS.md`
