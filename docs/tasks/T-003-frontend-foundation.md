# T-003. Frontend foundations

| | |
|---|---|
| Phase | 0 |
| Specs | [07](../specs/07-player-web.md), [08](../specs/08-admin-web.md) |
| Depends on | T-001 |
| Unblocks | T-004 |
| Model | strong |
| Size | L |
| Branch | `feature/T-003-frontend-foundation` |

## Owns

You may create and edit only these paths:

- `frontend/**`

## Do

1. Tokens, type and every `shared/ui` component of `docs/04-design-system.md`, with the page `/dev/ui`.
2. Transloco with one scope per feature, `LanguageToggle`, first language from the browser, memory, `<html lang>` and page titles.
3. Scope `errors` with a sentence in both languages for **each** `ErrorCode` of the contract. A test compares them.
4. `core`: session at startup, error interceptor, guards, `Money` and `ClubTime` pipes.
5. **Every** route of specs 07, 08 and 10 already registered, lazy and with a placeholder page, one `*.routes.ts` per feature. Later tasks only fill in their folder.
6. Player layout (header, footer with the legal links) and admin layout (navigation by role, phone version).
7. `npm run start:mock` with Prism.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Open `/dev/ui` at 360 px and 1280 px, with the keyboard only.
- [ ] Change the language: no text stays in the other one.
- [ ] The *Definition of done* in `AGENTS.md`

## Notes

- Look at your own work: take screenshots of `/dev/ui` and compare them with the *Direction* section. If it looks like a generic template, it is not finished.
