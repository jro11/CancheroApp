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

## Do

1. `/clubes` and `/c/:slug` with everything in the *Club page* section except real time (T-206).
2. The same list by hour on every size, as in `docs/design/club-page.html`. State in the URL.
3. Changing sport changes the court of the header and the color of the slots, with the components of T-005. Opening a link that already has a sport shows it without the animation.
4. Work against the mock API; the examples cover all slot states.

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
