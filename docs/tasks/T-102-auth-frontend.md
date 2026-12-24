# T-102. Account screens, home and legal pages

| | |
|---|---|
| Phase | 1 |
| Specs | [01](../specs/01-identity.md), [07](../specs/07-player-web.md) |
| Depends on | T-005 |
| Unblocks | T-108 |
| Model | standard |
| Size | M |
| Branch | `feature/T-102-auth-frontend` |

## Owns

You may create and edit only these paths:

- `frontend/src/app/features/auth/**`
- `frontend/src/app/features/home/**`
- `frontend/public/i18n/auth/**`
- `frontend/public/i18n/home/**`
- `frontend/src/app/core/http/api-error.ts` and its test, `frontend/src/app/shared/ui/input/**`, `frontend/src/app/shared/ui/select/**` and `frontend/src/app/shared/ui/ui-components.spec.ts`, granted during the review

## Do

1. Login, register, forgot and reset password, verify email. Return to the previous page after logging in.
2. Home page, privacy, terms and the "Botón de arrepentimiento" form with `resendBookingLink`. Legal texts are drafts and say so in a comment for the owner.
3. The password fields check the 72 bytes of spec 01 too, with a clear message.
4. Work against the mock API.
5. `/ingresar` and `/crear-cuenta` read `returnUrl`, which the guards already send, and pass it to each other. Only a path of this site is accepted: anything else goes to `/`.
6. The access to the demo on the home page is of T-304. Leave it out.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd frontend && npm run check`
- [ ] Go through every form with the keyboard and with a server error.
- [ ] The *Definition of done* in `AGENTS.md`
