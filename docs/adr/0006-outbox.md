# ADR 0006. Emails go through an outbox table

Status: accepted · 2026-12-22

## Context

If the email is sent inside the booking, a slow mail server blocks a payment. If it is sent after, a crash in between loses it.

## Decision

The message is saved in the same transaction as the change. A job sends it, with retries.

## Consequences

An email can be sent twice if the process dies just after sending and before writing it down. For a confirmation that is acceptable; losing it is not. Reminders use the same mechanism, with a future date.
