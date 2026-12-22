# T-101. Accounts and session

| | |
|---|---|
| Phase | 1 |
| Specs | [01](../specs/01-identity.md) |
| Depends on | T-004 |
| Unblocks | T-108 |
| Model | strong |
| Size | M |
| Branch | `feature/T-101-identity-backend` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/identity/**`
- `backend/src/test/java/com/courtbooking/identity/**`
- `e2e/tests/clubs.spec.ts`, only to remove the exception for the `404` of `/auth/session`

## Do

1. All `auth` and `profile` operations.
2. Tokens, limits and the end of sessions, as in the rules.
3. The name of the `Authentication` is the id of the user, not the email: `SignedInUser` and the sessions stored by Spring Session depend on it.
4. The limits per IP use `request.getRemoteAddr()`. Never read `X-Forwarded-For` in the code: T-109 configures which proxy is trusted.
5. `EmailVerified` event. Messages go to the `Outbox`; the templates are for T-202.
6. The development seed stores plain BCrypt hashes, without an `{id}` prefix. The `PasswordEncoder` has to accept them, also in databases that are already seeded: log in as `player@example.com` to check it.
7. Once `/auth/session` answers, remove the exception for its `404` from the end-to-end test.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-01-01** Given a new email, when registering, then the session is authenticated and a verification message is in the outbox.
- **AC-01-02** Given a registered email in other letter case, when registering, then `EMAIL_ALREADY_REGISTERED`.
- **AC-01-03** Given a wrong password or an unknown email, when logging in, then the same `INVALID_CREDENTIALS` response.
- **AC-01-04** Given a session cookie, when the server restarts, then the person is still logged in.
- **AC-01-05** Given a used or expired token, when verifying or resetting, then `TOKEN_INVALID`.
- **AC-01-06** Given two open sessions, when the password is reset, then both are ended.
- **AC-01-10** Given 10 failed logins for an email, when trying again, then `RATE_LIMITED`, even with the right password.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Register, log out and log in with `curl` and a cookie file. Log in with a seeded account too.
- [ ] `cd e2e && npx playwright test`
- [ ] The *Definition of done* in `AGENTS.md`
