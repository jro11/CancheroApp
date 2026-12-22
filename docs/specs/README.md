# Specs

One file per module. A spec says **what** must be true; the task says who does it and which files they may touch.

Each acceptance criterion has an id, such as `AC-03-04`. The test that proves it has the id in its name, so `grep -r "AC-03-04"` finds it.

Endpoints and fields are not repeated here: the contract is `docs/contracts/openapi.yaml`, and operations are named by their `operationId`.

| Spec | Module |
|---|---|
| [01](01-identity.md) | Accounts, session and roles |
| [02](02-clubs.md) | Clubs, courts, hours, prices |
| [03](03-availability-and-booking.md) | Availability, holds, bookings, cancellation |
| [04](04-payments.md) | Payments and refunds |
| [05](05-notifications.md) | Emails and reminders |
| [06](06-club-operations.md) | Agenda, manual bookings, recurring bookings, statistics |
| [07](07-player-web.md) | Player screens |
| [08](08-admin-web.md) | Admin screens |
| [09](09-player-benefits.md) | Benefits for registered players |
| [10](10-demo.md) | Public demo |
| [11](11-delivery-and-quality.md) | CI, deployment, security, performance |
