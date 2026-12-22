# Spec 01. Accounts, session and roles

**Goal.** People can have an account, and the system knows who is asking and what they may do. Booking never requires an account.

## Rules

1. Emails are stored in lowercase and are unique. Passwords have 10 to 72 characters and are hashed with BCrypt, which reads at most 72 bytes: a letter like `ñ` takes two. A longer one is `VALIDATION_FAILED`.
2. Registering logs the person in at once and sends a verification email. An unverified account can book; it cannot see earlier guest bookings or use slot alerts (spec 09).
3. The session is a server-side session in PostgreSQL with an HttpOnly cookie. It lasts 30 days without activity. Logging in changes the session id.
4. `getSession` always answers 200, also for guests, and sets the CSRF cookie. The frontend calls it once at startup.
5. Tokens for verification (48 h) and password reset (1 h) are random, 32 bytes, single-use and stored as SHA-256. A new one invalidates the earlier ones of the same purpose.
6. A password reset ends every other session of that user.
7. Nothing reveals whether an email is registered, except registration itself: `forgotPassword` always answers 204, and a wrong email and a wrong password give the same `INVALID_CREDENTIALS` in a similar time.
8. Limits: 10 failed logins per email and 30 per IP every 15 minutes; 5 registrations and 5 reset requests per IP every hour. Above that, `RATE_LIMITED`. The limits hold with parallel requests too.
9. Roles belong to a club: `OWNER` does everything; `STAFF` handles bookings and reads settings, but does not change settings, prices or team, and does not see statistics.
10. Other modules ask `ClubAccess.require(clubId, role)`. If the user is not in the club: `NOT_FOUND`. If the role is not enough: `FORBIDDEN`.

## Screens

Login, register, forgot password, reset password, verify email. After logging in, people return to where they were. Registration is offered after booking, never before.

## Acceptance criteria

- **AC-01-01** Given a new email, when registering, then the session is authenticated and a verification message is in the outbox.
- **AC-01-02** Given a registered email in other letter case, when registering, then `EMAIL_ALREADY_REGISTERED`.
- **AC-01-03** Given a wrong password or an unknown email, when logging in, then the same `INVALID_CREDENTIALS` response.
- **AC-01-04** Given a session cookie, when the server restarts, then the person is still logged in.
- **AC-01-05** Given a used or expired token, when verifying or resetting, then `TOKEN_INVALID`.
- **AC-01-06** Given two open sessions, when the password is reset, then both are ended.
- **AC-01-07** Given a `POST` without the CSRF header, then 403 and nothing changes.
- **AC-01-08** Given a member of club A, when calling any admin operation of club B, then 404. One parameterized test covers **every** admin operation in the contract.
- **AC-01-09** Given a STAFF member, when calling an operation marked `x-required-role: OWNER`, then 403.
- **AC-01-10** Given 10 failed logins for an email, when trying again, then `RATE_LIMITED`, even with the right password.

## Out of scope

Google login, two-factor authentication, account deletion from the interface (handled by email; the procedure is in the privacy page).
