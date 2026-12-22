# T-401. Accessibility, speed and texts

| | |
|---|---|
| Phase | 4 |
| Specs | [07](../specs/07-player-web.md), [08](../specs/08-admin-web.md) |
| Depends on | T-301, T-302, T-303, T-304, T-305 |
| Unblocks | T-403 |
| Model | strong |
| Size | M |
| Branch | `feature/T-401-frontend-audit` |

## Owns

You may create and edit only these paths:

- `frontend/**`

## Do

1. axe on every route, complete journeys with keyboard and screen reader, text at 200 %.
2. Size of the initial JavaScript, fonts, images. Installable PWA; **availability is never served from cache**.
3. Read all the Spanish and English aloud: glossary, tone, consistency.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-07-07** The whole journey works with the keyboard only, and axe finds no serious problem on any page.
- **AC-07-10** Lighthouse mobile on the club page: Performance ≥ 90, Accessibility ≥ 95.
- **AC-08-09** Every screen has its four states.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Lighthouse mobile 3 times on the deployed club page; report the median.
- [ ] The *Definition of done* in `AGENTS.md`
