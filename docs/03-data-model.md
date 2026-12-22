# 03. Data model

The schema is `docs/contracts/schema.sql`. It loads cleanly on PostgreSQL 16. This page explains what the SQL cannot say on its own.

```mermaid
erDiagram
  club ||--o{ club_member : has
  app_user ||--o{ club_member : is
  club ||--o{ court : has
  club ||--o{ opening_hours : opens
  club ||--o{ price_rule : charges
  court ||--o{ booking : "is occupied by"
  booking_series ||--o{ booking : repeats
  app_user |o--o{ booking : "may own"
  booking ||--o| payment : "is secured by"
  payment ||--o| refund : "may return"
```

## Decisions worth knowing

- **One table for everything that occupies a court.** Online bookings, manual bookings, recurring ones and maintenance blocks are all rows of `booking`. That way a single exclusion constraint, `booking_no_overlap`, makes an overlap impossible, whoever writes it.
- **Which statuses occupy a court:** `PENDING_PAYMENT`, `CONFIRMED`, `COMPLETED`, `NO_SHOW`. `CANCELLED` and `EXPIRED` do not.
- **An expired hold still occupies the court until its status changes.** The constraint does not look at the clock. So creating a booking first expires overdue holds on that court, in the same transaction (spec 03).
- **Tenant-safe foreign keys.** `booking`, `price_rule`, `booking_series` and `slot_alert` reference `court (id, club_id)`. A row cannot point to a court of another club. `payment` references `booking (id, club_id)` in the same way.
- **Minutes instead of `time`.** Clubs close after midnight. A Friday that ends at 01:30 is `closes_minute = 1530`, still part of Friday.
- **Cents.** `bigint`, no decimals anywhere. Deposits round **up** to a whole peso.
- **`payment.id` is the external reference** sent to the provider, and `refund.id` is the idempotency key of the refund.
- **Ids are UUIDs created by the application**, time-ordered (version 7). Players only ever see `reference`, 8 characters without I, O, 0 or 1.

## Booking status

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: online booking
  [*] --> CONFIRMED: manual, series or block
  PENDING_PAYMENT --> CONFIRMED: payment approved
  PENDING_PAYMENT --> EXPIRED: hold ran out or payment failed
  EXPIRED --> CONFIRMED: late payment and slot still free
  CONFIRMED --> CANCELLED: player or club
  CONFIRMED --> COMPLETED: time passed or staff
  CONFIRMED --> NO_SHOW: staff
  COMPLETED --> NO_SHOW: staff corrects
  NO_SHOW --> COMPLETED: staff corrects
```

Any other change is `INVALID_STATUS_TRANSITION`. The transition table lives in one place in the code and has a test for each cell.

## Payment status

`CREATED → PAID | FAILED | EXPIRED`, `EXPIRED → PAID` (late), `PAID → REFUNDED | CHARGED_BACK`.
