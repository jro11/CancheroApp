# ADR 0003. The API contract comes first

Status: accepted · 2026-12-22

## Context

Several agents write frontend and backend at the same time, without talking to each other.

## Decision

`openapi.yaml` is written before the code. The backend generates its interfaces and the frontend its client. Prism serves its examples as a mock API.

## Consequences

- The frontend moves forward without waiting for the backend.
- A difference between both breaks the build, not production.
- Changing the contract is a deliberate step, by one owner.
