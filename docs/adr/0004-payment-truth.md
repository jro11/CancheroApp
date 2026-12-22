# ADR 0004. The provider's state is the truth, not the notification

Status: accepted · 2026-12-22

## Context

Mercado Pago notifications can arrive repeated, late, out of order, or never. Anyone can send a false one.

## Decision

A notification is only a hint to go and ask for the order. One method processes orders, whether the trigger is a notification, the reconciliation job or the player coming back. The change is decided from the current state of the payment, under a lock.

We use Checkout Pro on the Orders API, the current one, not the older preferences API.

## Alternatives

Remembering processed notification ids: it stops exact repetitions, but not lost, out-of-order or false ones.

## Consequences

One extra call to the provider for each notification. In exchange, processing twice is harmless and a lost notification fixes itself.
