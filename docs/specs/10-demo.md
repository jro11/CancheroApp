# Spec 10. Public demo

**Goal.** Someone reviewing a job application understands and tries the product in two minutes, without registering and without breaking it for the next visitor.

## How it works

1. A separate deployment with `APP_DEMO_ENABLED=true`, fake payments and emails that are never sent. It shares nothing with a club in production.
2. The home page has two buttons: **"Probar como jugador"** and **"Probar como dueño"**.
3. `startDemo` creates **a private club for that visitor** from a template: random slug, 4 courts, prices, 3 weeks of past bookings and a busy current day, with a user already logged in. Nobody sees or changes anybody else's data. Multi-tenancy, which the product needs anyway, makes this almost free.
4. A thin bar says it is a demo, that nothing is real, and lets the visitor change role or start again.
5. It expires after 24 hours and a job deletes it with everything it has. Limits: 5 demos per IP per hour, 500 active in total.
6. "Simular otra reserva" makes a fictitious player book a court, so the visitor sees the agenda change live without opening two windows.
7. The dates of the sample data are relative to today, so it always looks alive.

## Before T-304

The demo can be deployed before the private clubs exist, closed: the sample data of development is loaded, and the proxy asks for a password for the whole site except the health check. The server's `.env` keeps only its hash. Payments are simulated and no email is sent, as above. T-304 removes the password and the sample data.

## Acceptance criteria

- **AC-10-01** From the home page to a populated agenda in one click and under 3 seconds.
- **AC-10-02** Two visitors at the same time do not see each other's changes.
- **AC-10-03** After expiring, no row of that club or its user is left.
- **AC-10-04** With the demo disabled, `startDemo` is 404 and the buttons do not exist.
- **AC-10-05** With the demo enabled, no email leaves and no request goes to Mercado Pago. A test proves it.
- **AC-10-06** The visitor can do the whole journey: book as a player, pay with the simulation, change role and see it in the agenda.
- **AC-10-07** (until T-304) Without the password, every page, file and operation of the API of the demo answers 401; with it, the journey of a player works. The health check answers without it.
- **AC-10-08** (until T-304) With the demo enabled, the clubs and accounts of the sample data are there after the first start, and a second start does not repeat them. With `prod` and the demo disabled there is none.
