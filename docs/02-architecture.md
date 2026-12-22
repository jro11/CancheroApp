# 02. Architecture

## Overview

A modular monolith and a single-page app on the same origin, with one PostgreSQL. The reasons are in `docs/adr/`.

```mermaid
flowchart LR
  P[Player's phone] --> C[Caddy: TLS, static files, proxy]
  A[Club's browser] --> C
  C -->|/| S[Angular app]
  C -->|/api| B[Spring Boot]
  B --> D[(PostgreSQL)]
  B -->|create order, refund| M[Mercado Pago]
  M -->|webhook| C
  B -->|outbox| R[Email provider]
```

## Stack

Versions checked on 2026-12-22. T-001 pins the latest patch of each line.

| Part | Choice | Note |
|---|---|---|
| Java | 25 (LTS) | Spring Boot 4 needs 17 or later |
| Spring Boot | 4.2.x | Released 2026-11-19. If a library we need does not support it yet, use 4.1.x and write it in the PR |
| Persistence | Spring Data JPA, Flyway | JPQL or native SQL for availability and statistics |
| Database | PostgreSQL 18 | Needs the `btree_gist` extension |
| Sessions | Spring Session JDBC | Survive a restart |
| API code generation | openapi-generator, `spring` generator | `interfaceOnly`, `useTags`, `useSpringBoot4`, `skipDefaultInterface` |
| Angular | 22.x | Needs Node 22.22+, 24.15+ or 26, and TypeScript **6.0.x** (not 7) |
| UI | Angular CDK, Angular Aria, Tailwind CSS 4 | Own components in `shared/ui` |
| Translations | Transloco 8 | Changes language at runtime. Angular's built-in i18n builds one app per language, so it does not fit |
| API client | ng-openapi-gen 1.x | Checked: generates and compiles from our contract with TypeScript 6 |
| Font | `@fontsource-variable/archivo` | Self-hosted |
| Tests | JUnit 5, Testcontainers, ArchUnit, WireMock, Vitest, Playwright, k6 | |
| Mock API | Prism | `openapi.yaml` has realistic examples |
| Local mail | Mailpit | |
| Delivery | Docker Compose, Caddy, GitHub Actions | Images for amd64 and arm64 |

Not in the stack, on purpose: Kafka, Redis, microservices, Kubernetes. See ADR 0001.

## Repository

```
├─ backend/src/main/java/com/courtbooking/
│  ├─ identity/       accounts, session, tokens, membership checks
│  ├─ club/           clubs, courts, hours, prices, policy, team
│  ├─ booking/        availability, holds, bookings, series, agenda
│  ├─ payment/        provider port, fake and Mercado Pago adapters, refunds
│  ├─ notification/   templates, sender, outbox job
│  ├─ player/         favourites, slot alerts
│  ├─ stats/
│  ├─ demo/
│  └─ shared/         errors, clock, ids, security config, audit, `Outbox` interface
├─ frontend/
│  ├─ public/i18n/<scope>/{es,en}.json
│  └─ src/app/
│     ├─ api/         generated, not committed
│     ├─ core/        session, interceptors, locale, club time
│     ├─ shared/ui/   design system components
│     └─ features/{home,club,booking,dev-checkout,auth,account,admin,demo}/
├─ e2e/               Playwright and k6
├─ infra/             compose.prod.yml, Caddyfile, backup scripts
├─ docs/
└─ compose.yml        PostgreSQL and Mailpit for development
```

## Module rules

- Each feature exposes a small public API: service interfaces, records and events at the package root. Everything else is in `internal`.
- Allowed dependencies: `club → identity`; `booking → club, identity, payment`; `payment → booking` only through events; `notification`, `player`, `stats`, `demo` and `seed` depend on others, nobody depends on them; everybody may use `shared`, and `shared` uses nobody. There are no cycles.
- When a module needs something from one it may not depend on, it asks through an interface that the other implements. `Outbox` is declared in `shared` and implemented by `notification`; `ClubLabels` is declared in `identity` and implemented by `club`.
- Modules react to each other with Spring application events:

| Event | Published by | Consumed by |
|---|---|---|
| `PaymentApproved`, `PaymentRejected` | payment | booking |
| `BookingConfirmed`, `BookingCancelled`, `BookingExpired`, `BookingCreated` | booking | notification, player, realtime |
| `RefundSucceeded`, `RefundFailed` | payment | notification |

- Consumers that write to the database run in the **same transaction** (`@EventListener`), so the change and its outbox message are saved together or not at all. Only the realtime notifier uses `@TransactionalEventListener(AFTER_COMMIT)`.

## Requests

- Each tag of `openapi.yaml` becomes one interface, implemented by one controller. So all the operations of a tag belong to the same module and the same task.
- Base path `/api/v1`. Errors are `application/problem+json` with a stable `code`.
- Session cookie `SESSION`: HttpOnly, Secure, SameSite=Lax. CSRF through the `XSRF-TOKEN` cookie and `X-XSRF-TOKEN` header, which Angular handles by itself. Webhooks are exempt because they are signed.
- Lists are paginated with `page` and `size`.

## Scheduled jobs

One instance runs in version 1. Jobs still claim rows with `FOR UPDATE SKIP LOCKED`, so a second instance would be safe.

| Job | Every | Does |
|---|---|---|
| Expire holds | 30 s | `PENDING_PAYMENT` past `hold_expires_at` → `EXPIRED` |
| Reconcile payments | 1 min | Asks the provider about `CREATED` payments older than 2 min, up to 24 h |
| Process refunds | 1 min | Sends pending refunds, with backoff |
| Send outbox | 5 s | Sends due emails |
| Complete bookings | 15 min | `CONFIRMED` that ended → `COMPLETED` |
| Clean up demos | 1 h | Deletes expired demo clubs |

## Configuration

Everything comes from environment variables, documented in `.env.example`. The application fails at startup if a required one is missing.

| Variable | Example | |
|---|---|---|
| `APP_BASE_URL` | `http://localhost:4200` | Links in emails and return URLs |
| `APP_MANAGE_TOKEN_SECRET` | 32 random bytes | Signs guest links |
| `APP_PAYMENTS_PROVIDER` | `fake` or `mercadopago` | |
| `MP_ACCESS_TOKEN`, `MP_WEBHOOK_SECRET` | | Only with `mercadopago` |
| `APP_MAIL_FROM`, `SPRING_MAIL_*` | | SMTP. Mailpit locally |
| `APP_DEMO_ENABLED` | `false` | |
| `SPRING_DATASOURCE_*` | | |

The combination `fake` with the `prod` profile is refused at startup unless `APP_DEMO_ENABLED=true`.
