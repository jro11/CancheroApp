# ADR 0001. A modular monolith, not microservices

Status: accepted · 2026-12-22

## Context

One developer, one product, clubs with a few hundred bookings a week. The author knows microservices, Kafka and Redis.

## Decision

One Spring Boot application with modules separated by package, checked by ArchUnit, and one PostgreSQL. Events between modules are in-process.

## Why

Creating a booking touches availability, payment and notifications, and it must be all or nothing. In one database that is a transaction. Split into services it would be a saga, with new ways to fail and no benefit at this size.

## Consequences

- Real-time connections and rate limits live in the memory of one instance. With a second instance, they would move to PostgreSQL `LISTEN/NOTIFY` or Redis.
- The boundaries make it possible to extract a module later if there is a reason.
