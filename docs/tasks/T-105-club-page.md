# T-105. Club page

| | |
|---|---|
| Phase | 1 |
| Specs | [07](../specs/07-player-web.md) |
| Depends on | T-005 |
| Unblocks | T-108 |
| Model | strong |
| Size | L |
| Branch | `feature/T-105-club-page` |

## Owns

You may create and edit only these paths:

- `frontend/src/app/features/club/**`
- `frontend/public/i18n/club/**`
- `frontend/src/app/shared/ui/slot-button/**`, only for the note about narrow slots
- `frontend/src/app/shared/layouts/player-layout/**`, `frontend/src/app/shared/layouts/layouts.spec.ts` and `frontend/src/app/shared/ui/date-strip/**`, granted during the review
- `e2e/tests/clubs.spec.ts`, only if the structure of `/clubes` changes. It keeps checking everything it checks now

## Do

1. `/clubes` and `/c/:slug` with everything in the *Club page* section except real time (T-206).
2. The same list by hour on every size, as in `docs/design/club-page.html`. State in the URL.
3. Changing sport changes the court of the header and the color of the slots, with the components of T-005. Opening a link that already has a sport shows it without the animation.
4. Work against the mock API; the examples cover all slot states.
5. `/clubes`: add the filter by city, visible only when there are clubs in more than one.
6. The alert for registered players is of T-302. Leave it out.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-07-03** The browser is in Madrid and the club in Córdoba: the hours are Córdoba's.
- **AC-07-09** No horizontal scroll from 320 px, and nothing breaks with the text at 200 %.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Screenshots at 320, 360, 768 and 1280 px, in both languages, attached to the PR.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- This is the screen a recruiter sees first. It is worth the time.
- Narrow slots: in `/dev/ui` at 390 px the word "Reservándose" splits as "Reservándos-e". With normal text no word of a slot may split from 320 px up: give the column of a court enough width, or use fewer columns. Only at 200 % may a long word break.
- `/clubes` is already done by T-005 and approved by the owner. Do not change how it looks.
- `CourtScene` keeps one drawing per court with a fixed `href`. Changing it brings back a blink that the owner saw in Firefox.
