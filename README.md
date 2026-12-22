# Canchero

**Book your court in a minute.** Court booking for padel and 5-a-side football clubs in Argentina, with a deposit that keeps no-shows away.

> 🚧 **In development.** The design is finished and the code is on its way. This page describes what version 1 will do.

*Canchero* (Argentine Spanish): the person who looks after the court. Also, someone who moves around it with ease.

## The problem

Small clubs take bookings over WhatsApp. Someone answers every message, two groups turn up for the same court, and people do not show up because booking cost them nothing.

## What it does

**For players:** open the club's link, pick a free slot, pay the deposit with Mercado Pago. No account needed. In Spanish or English.

**For clubs:** today's agenda on one screen, phone bookings, weekly regulars, prices by day and hour, and statistics.

## The interesting parts

- **A court cannot be sold twice.** The guarantee is a PostgreSQL exclusion constraint, not an `if`. Before writing any application code, 80 simultaneous attempts on one slot were tried against it: one got in, 79 were rejected. [Why](docs/adr/0002-exclusion-constraint.md)
- **Every payment ends in a booking or a refund.** Payment notifications can be repeated, late, lost or false, so they are only a hint to ask the provider. [Why](docs/adr/0004-payment-truth.md)
- **One application on purpose.** A modular monolith, because booking, payment and email have to succeed or fail together. [Why](docs/adr/0001-modular-monolith.md)

## Stack

Java 25 · Spring Boot 4 · PostgreSQL 18 · Angular 22 · TypeScript · Tailwind CSS · Docker · GitHub Actions · Testcontainers · Playwright

## Run it locally

Requirements: Java 25, Node.js 22.22+ (or 24.15+), and Docker.

1. Start PostgreSQL 18 and Mailpit:

   ```bash
   docker compose up -d
   ```

2. Run the backend (activates the `dev` profile, generates API interfaces from `docs/contracts/openapi.yaml`, runs Flyway migrations, and seeds **Club Demo** and **Club Norte**):

   ```bash
   cd backend && ./mvnw spring-boot:run
   ```

3. Install frontend dependencies and start the app (generates the API client automatically):

   ```bash
   cd frontend && npm ci && npm start
   ```

These commands are for a Bash shell. Windows PowerShell 5.1 has no `&&`, so run one command per line there:

```powershell
# First terminal, from the repository root
docker compose up -d
cd backend
.\mvnw.cmd spring-boot:run

# Second terminal, from the repository root
cd frontend
npm ci
npm start
```

Open `http://localhost:4200/clubes` to see the seeded clubs (**Club Demo** and **Club Norte**). Development accounts: `owner@example.com`, `staff@example.com`, and `player@example.com` (password: `demo-password`).

Optional: copy `.env.example` to `.env` if you want custom ports (for example, when running multiple worktrees in parallel).

To run the frontend against the Prism mock API instead of the backend:

```bash
cd frontend && npm run start:mock
```

To run the verification checks:

```bash
cd backend && ./mvnw verify
cd frontend && npm run check
cd e2e && npm ci && npx playwright install chromium && npx playwright test
```

## How it is built

The product was specified first: [scope](docs/00-vision.md), [architecture](docs/02-architecture.md), [API contract](docs/contracts/openapi.yaml), [decisions](docs/adr/) and [acceptance criteria](docs/specs/README.md). AI agents write code against those documents, and I review and answer for the result. The [process](docs/orchestration.md) is public too.

## Author

Jerónimo Guemberena, full stack developer in Córdoba, Argentina.
