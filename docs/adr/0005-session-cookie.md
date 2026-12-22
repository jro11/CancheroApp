# ADR 0005. Session cookie, not JWT in the browser

Status: accepted · 2026-12-22

## Context

The web app and the API share an origin. There is no mobile app and there are no third-party clients.

## Decision

A server-side session in PostgreSQL, with an HttpOnly, Secure, SameSite=Lax cookie and CSRF protection.

## Why

A JWT in `localStorage` can be read by any injected script and cannot be revoked. Here, ending every session after a password reset is deleting rows.

## Consequences

Each authenticated request reads the session from the database. If another client needs tokens one day, it will be an addition, not a replacement.
