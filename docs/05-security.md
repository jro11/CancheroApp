# 05. Security

What we protect, who could attack it and how, what protects it, and which risks we accept in version 1. It gathers what the specs and the ADRs already decided: if they differ, the spec is right. Reviewed on 2026-12-23. What nobody has decided is at the end, as questions for the owner.

## What we protect

| | Why it matters |
|---|---|
| **The money** of deposits and refunds | Every payment ends in a booking or in a refund, exactly once |
| **The calendar** of each club | A court sold twice, or blocked by someone who never pays, is what the product promises to avoid |
| **Personal data**: name, email, phone, bookings | Ley 25.326, and the trust of the club and its players |
| **The isolation between clubs** | One installation serves competitors |
| **Accounts and links** that give access to a booking | Whoever has them can see and cancel |
| **Secrets**: Mercado Pago, signature of the links, database, backups, server | Each one opens everything above |

We never have card data: the player types it at Mercado Pago.

## Who could attack

- **Anyone on the internet**, with a script and no account.
- **A player** who wants to play without paying, or to see the booking of someone else.
- **A person of a club** who wants data of another club, or a `STAFF` who wants what only the `OWNER` may do.
- **Whoever gets** a link, a password, a backup or an open session that is not theirs.
- **Our own chain**: a dependency with malicious code, a secret in the repository, an agent that makes a mistake.

## How, and what stops it

**Now**: in `develop`, with tests. **T-xxx**: the task that brings it; until then it does not protect.

| Attack | Protection | State |
|---|---|---|
| Send a false "paid" notification | The notification is only a hint: we ask the provider, and compare reference, currency and amount ([ADR 0004](adr/0004-payment-truth.md)) | Now |
| | Signature of the webhook, 401 without it | T-201 |
| Repeat or reorder notifications, to confirm or refund twice | State of the payment under a lock, one refund per payment, idempotency keys ([spec 04](specs/04-payments.md)) | Now |
| Pay with the simulated provider in production | The application does not start with `prod` and `fake`, unless it is the demo | Now |
| Two people book the same slot at once | Lock on the court and exclusion constraint ([ADR 0002](adr/0002-exclusion-constraint.md)) | Now |
| Block a whole day with bookings that are never paid | A hold ends in minutes | Now |
| | 2 live holds per email, 10 per IP, 10 attempts every 10 minutes per IP ([spec 11](specs/11-delivery-and-quality.md)) | **T-305, see question 1** |
| Guess the link of a booking | Token signed with HMAC-SHA256, compared in constant time; a wrong one looks like a booking that does not exist. It never travels in the path, so it does not reach the logs ([spec 03](specs/03-availability-and-booking.md)) | Now |
| Try passwords, or find out who has an account | BCrypt; 10 failures per email and 30 per IP every 15 minutes; same answer and similar time for a wrong email or password ([spec 01](specs/01-identity.md)) | Now |
| Take over the earlier bookings of an email | They join an account only after verifying the email ([spec 09](specs/09-player-benefits.md)) | T-301 |
| Steal the session with a script | HttpOnly, Secure and SameSite cookie, no token of the session in the browser ([ADR 0005](adr/0005-session-cookie.md)) | Now |
| | CSP without `unsafe-inline` for scripts, `frame-ancestors 'none'`, HSTS | T-109 |
| Act on behalf of someone from another site | CSRF token in every operation that changes something, except the signed webhook | Now |
| See or change another club | Access is checked before loading anything, and another club is `404`; every operation filters by club | Now |
| | One test goes through **every** operation of the panel by itself | T-203 |
| Fake the IP to avoid the limits | The code reads only the address of the connection; only our proxy may declare another | Now in the code, T-109 in the proxy |
| Reach the database or the administration from outside, or send huge requests | Only the proxy is published, with 64 KB per request; the database has a network of its own; only the health check is visible | T-109 |
| HTML in a name, to deceive with our emails | Escaped in the templates | T-202 |
| Steal a backup | Encrypted, outside the VM, 14 days | T-109, and the place outside is still missing |
| Read personal data or secrets in the logs | Database errors carry no values. Masking, with a test that searches for them, is missing | Now in part, T-201 and T-305 |
| Vulnerable dependency, secret in the repository | Trivy and `npm audit` in each pull request; nobody adds a dependency without permission; the owner does every merge | Now |

T-305 also goes through the OWASP Top 10.

## Risks we accept in version 1

| Risk | Why | Decided in |
|---|---|---|
| **No second factor**, not even for owners. With the password of an owner, someone controls that club | Out of scope. The limits and the audit log help; they do not replace it | Spec 01 |
| Registering reveals that an email already has an account, and 10 wrong passwords lock someone out for 15 minutes | The price of a clear message and of the limits | Spec 01 |
| The limits live in the memory of one instance: a restart sets them to zero | One instance is enough | ADR 0001 |
| One server with a backup every night: if it is lost, so is what happened since the backup | Size of the project | Spec 11 |
| All the clubs collect in one Mercado Pago account | Only valid for the demo or for **one** club with its own account. Not for a second one | Vision |
| `localStorage` keeps the link of a booking for 24 hours. Whoever uses that same browser can open it | The player comes back from paying without the link | Spec 07 |

## Questions for the owner

Nobody has decided these. Until there is an answer, they are not accepted risks.

1. **Limits on holds before the first public deployment?** Today a script can block all the courts for free, again and again. The limits are in T-305 (phase 3), and the demo can be public before. *Proposal: move them to a small task before the first deployment.*
2. **A limit for asking for the link of a booking again?** Whoever knows the reference and the email of someone can fill their inbox. No spec has a limit. *Proposal: 5 per hour and per IP, in the same task.*
3. **When does the link of a booking stop working?** Today, never, and one link cannot be cancelled without changing the secret, which cancels them all. *Proposal: 30 days after the match.*
4. **How long do we keep the other personal data?** Only bookings have a term (24 months). Sent emails (`outbox_message` keeps the address), recurring bookings, notifications of payments and accounts without use have none, and the privacy page has to say it.
5. **`demo` and `prod` on the same server?** Spec 11 says one VM with both. The demo is open to anyone and would share the machine with real data; also, both need ports 80 and 443. *Proposal: two servers, or no `prod` until there is a real club.*
6. **Who answers when something goes wrong?** Missing: a real address for security and privacy, who tells the clubs and the players about a leak, and who keeps a copy of the secrets outside the server.
