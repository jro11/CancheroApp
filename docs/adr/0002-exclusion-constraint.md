# ADR 0002. The database prevents overlaps

Status: accepted · 2026-12-22

## Context

Two people can press "Reservar" on the same slot in the same millisecond. Checking and then inserting leaves a gap between both.

## Decision

An exclusion constraint on `(court_id, time range)` for the statuses that occupy a court, plus a lock on the court row at the start of every write.

## Alternatives

- **Check in Java:** fails with two requests at once.
- **`UNIQUE (court_id, starts_at)`:** does not see a manual booking from 19:00 to 20:00 against a slot from 18:00 to 19:30.
- **Lock only:** works while every programmer remembers it.
- **PostgreSQL 18 `WITHOUT OVERLAPS`:** cannot be limited to some statuses, and cancelled bookings must not count.
- **Serializable isolation:** correct, but every transaction must be prepared to retry.

## Evidence

Tried before writing any application code, on PostgreSQL 16: 80 simultaneous inserts for one slot, 6 rounds. Always 1 accepted and 79 rejected, with no deadlocks.

## Consequences

An expired hold occupies the court until its status changes, because a constraint cannot read the clock. Creating a booking cleans them first.
