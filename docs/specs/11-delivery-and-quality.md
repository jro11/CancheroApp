# Spec 11. Delivery, security and quality

## CI

On each pull request, in parallel, under 10 minutes:

1. **contract:** `redocly lint`, and both generated clients compile.
2. **backend:** `./mvnw verify`, including Testcontainers, ArchUnit and the concurrency test.
3. **frontend:** `npm run check`.
4. **e2e:** the app with the fake provider and Playwright's `@smoke` tests.
5. **security:** secret scan, vulnerable dependencies.

`main` and `develop` are protected: green CI and no direct pushes.

## Deployment

- One Linux VM with Docker Compose: Caddy (automatic TLS, static files, proxy), the backend and PostgreSQL. **One server, with the environment `demo` only.** There is no `prod` until there is a real club; then it gets a server, a database, secrets and a domain of its own, because the demo is open to anyone. The deployment of `prod` is prepared and stays off.
- Merging to `main`, which happens with a release or a hotfix, builds amd64 and arm64 images and deploys `demo`. `prod`, when it exists, is manual with approval.
- After deploying, a health check and a smoke test; if they fail, back to the previous image.
- Database changes are compatible with the previous version of the code (expand, then contract).
- Caddy does not buffer `text/event-stream`.
- Backups: `pg_dump` every night, encrypted, outside the VM, 14 days kept. **A restore script that has been run at least once**, with its date in the runbook.
- An external monitor on `/actuator/health/readiness` and on the club page.

## Security

- Headers: a CSP without `unsafe-inline` for scripts, HSTS, `nosniff`, `frame-ancestors 'none'`, `Referrer-Policy: strict-origin-when-cross-origin`.
- Limits per IP: 10 booking attempts per 10 minutes, plus those of specs 01, 03 and 10. Bucket4j in memory is enough with one instance. The real IP comes only from our own proxy, never from a header the visitor can write.
- At most 2 live holds per email and 10 per IP (mobile networks share addresses), so nobody can block the whole day without paying.
- Logs without passwords, tokens, cookies, full emails or phones.
- Input limits come from the contract, plus 64 KB per request.
- Actuator shows only health to the outside.

### Limits on bookings

- They count for the whole installation, not for each club, and hold with parallel requests too. Above any of them, `RATE_LIMITED` and nothing is saved.
- **Attempt:** a valid `createBooking` with a new `Idempotency-Key`, whatever happens later (`SLOT_TAKEN` counts). A repeated key that gets its first answer is not another attempt, and neither limit stops it.
- **Live hold:** a booking in `PENDING_PAYMENT` whose `hold_expires_at` has not passed. One that ran out does not count, even if the job has not expired it yet.
- Emails are compared without spaces around them and without case.
- The IP is not stored in the database or in the logs.

## Privacy

- Data is what is needed for a booking: name, email, phone. The privacy page says what, why, how long, and how to see, correct or delete it (Ley 25.326).
- How long each thing is kept. A job deletes what is older, and the privacy page says the same:

| Data | Kept |
|---|---|
| Bookings | 24 months after the match. Then they lose their personal data and stay for the statistics |
| Recurring bookings | 24 months after the last date. Then they lose their personal data |
| Emails sent or discarded, notifications of payments | 6 months |
| Accounts of players without use: no login and no booking | 24 months. **An email warns 30 days before** (`account-expiring`); logging in keeps the account. The members of a club are not deleted |

- Whoever writes about their data or about a security problem reaches the owner of the product. The address is a value the owner fills in (`docs/human-checklist.md`).
- Registering the database with the AAIP and the terms of use are the owner's responsibility before real customers. See `docs/human-checklist.md`.

## Observability

JSON logs with a request id that also reaches the response. Micrometer metrics: bookings by result, clashes, payments by state, webhook delay, pending and dead messages, refunds failed.

## Performance

With k6, one club with 8 courts and a year of data (about 30,000 bookings), on a 2-core machine:

- Availability: p95 under 150 ms with 50 requests per second.
- 100 people for 10 slots at once: 10 bookings, 90 clear rejections, no 500 error.
- Initial JavaScript for the club page: under 200 KB compressed.

Publish the real numbers with their conditions, also if they fall short.

## Acceptance criteria

- **AC-11-01** `git clone`, `docker compose up -d` and two commands give a working app with data. Tested on a clean machine.
- **AC-11-02** A change in `openapi.yaml` that the code does not follow breaks the build.
- **AC-11-03** A missing translation breaks the build.
- **AC-11-04** A backup is restored in an empty database and the application starts.
- **AC-11-05** A third live hold from the same email is rejected with `RATE_LIMITED`.
- **AC-11-06** The performance goals are measured and written in the README.
- **AC-11-07** A failed deployment goes back on its own.
- **AC-11-08** The eleventh booking attempt from one IP within 10 minutes is rejected with `RATE_LIMITED`; another IP can still book, and the first one can again when the 10 minutes pass.
- **AC-11-09** An eleventh live hold from the same IP, with different emails, is rejected with `RATE_LIMITED`; when one of them is paid, expires or is cancelled, the next one is accepted.
- **AC-11-10** Requests that change `X-Forwarded-For` or `Forwarded` each time count as the same IP, directly and through the proxy.
- **AC-11-11** Each kind of data of the table in *Privacy* is deleted when its term passes and not before.
- **AC-11-12** An unused account gets one warning 30 days before; if the player logs in, it is kept; if not, it is deleted, and its bookings stay without personal data. Without a warning that was sent, nothing is deleted.
- **AC-11-13** Given a server's `.env` where any secret keeps its example value, then the deployment stops, names the variable, and what was running stays as it was.
