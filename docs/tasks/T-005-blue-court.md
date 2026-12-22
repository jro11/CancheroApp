# T-005. New visual style

| | |
|---|---|
| Phase | 0 |
| Specs | [04 Design system](../04-design-system.md), [07](../specs/07-player-web.md) |
| Depends on | T-004 |
| Unblocks | T-102, T-105, T-107 |
| Model | strong |
| Size | L |
| Branch | `feature/T-005-blue-court` |

The first style looked like a generic template. The owner chose another one, "blue court". This task moves the frontend to it before the real screens are built.

## Owns

You may create and edit only these paths:

- `frontend/**`, except `src/app/features/dev-checkout/**` and `public/i18n/dev-checkout/**`: T-106 works there at the same time
- `e2e/tests/clubs.spec.ts`, only to follow the new texts and structure of `/clubes`. It keeps checking everything it checks now

No new dependencies.

## Do

1. Read `docs/04-design-system.md` and open the files of `docs/design/` in a browser, on phone and desktop sizes.
2. Replace the values in `styles/tokens.css` and the Tailwind theme. Keep the names that exist with their prefix (`--color-court`, not `--court`), add the new ones, and delete what nobody uses.
3. The font file with the width axis is already imported in `styles.css`. Check that the widths really change on screen.
4. Update every component of `shared/ui`, and add `SportTabs`, `BookingBar`, `ClubHero`, `PageHero` and `CourtPlan`. The drawings go into the app as files.
5. Color by sport: draw the header courts of football and tennis, and build the change of sport as `docs/04-design-system.md` describes it. `/dev/ui` shows `SportTabs`, `ClubHero` and some slots working together, so the change can be tried there. T-105 uses it on the club page.
6. Apply it to the player layout and the admin layout. Keep every link of the header and the footer, also on phones: the reference does not show them, the product needs them.
7. The player layout must also be able to hold the club page (picture on the left, hours and footer on the right), because T-105 cannot edit it.
8. Apply it to `/clubes`: title "¿Dónde jugás?" ("Where are you playing?"), the whole club is one link, and `SportTabs` filters with the `sport` parameter of `listClubs`. The tabs are the sports of the clubs that exist. Keep its four states. Leave out what the contract does not return.
9. Take the link to `/dev/ui` out of the navigation. The page stays, only in development.
10. After the first look of the owner (2026-12-22): the ball carries the change of sport, and the list shows each club as a court seen from inside. Both are described in `docs/04-design-system.md` and drawn in `docs/design/ball-and-list.html`.

Do not build the club page or the booking screens: they belong to T-105 and T-107.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] `cd e2e && npx playwright test`
- [ ] No hex color outside the tokens and the drawings: search for `#[0-9a-fA-F]{3,8}` in `frontend/src`.
- [ ] Screenshots of `/clubes` and `/dev/ui` at 390 and 1280 px in the PR, each next to the matching picture of `docs/design/`. List every difference and why it is there.
- [ ] A short recording, or a sequence of pictures, of the change from padel to football to tennis on `/dev/ui`, on phone and desktop. With `prefers-reduced-motion` there is no movement.
- [ ] `/clubes` at 320 px, and with the text at 200 %: nothing is cut and there is no horizontal scroll.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- A slot must be recognizable as a small court, and a name in wide heavy letters. If either looks ordinary, compare the CSS with `reference.css`.
- The owner approves this one by looking at it. Do not merge without that approval.
