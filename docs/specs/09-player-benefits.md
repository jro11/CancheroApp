# Spec 09. Benefits for registered players

> **Status: accepted** by the owner on 2026-12-22, with all four benefits. The module is separate and each club can turn its parts on or off.

**Goal.** A good reason to register that never punishes guests. Booking as a guest stays equally fast.

## Benefits

| # | Benefit | What it costs the club | Default |
|---|---|---|---|
| 1 | **Book earlier:** 14 days ahead instead of 7 | Nothing | On, each club sets both numbers |
| 2 | **Lower deposit for reliable players:** 15 % instead of 30 % after 5 completed bookings with no no-show in the last 180 days | A little less protection, only with people who always show up | Off, the club decides |
| 3 | **Tell me if it frees up:** an email when a taken slot is released | Nothing; it fills cancellations | On |
| 4 | **My bookings, book again in two taps, favourite clubs, details filled in** | Nothing | On |

Number 1 is the main hook: good hours go first, and it costs nobody anything. Number 2 is the one that helps clubs with no-shows.

Discarded for version 1: points and free matches. They cost the club money, need accounting and expiry rules, and invite abuse.

## Rules

1. The terms of a player come from one place, `PlayerTerms.of(club, user)`, with window and deposit percentage. Availability and booking creation both use it, so the price shown is the price charged.
2. The reduced deposit counts `COMPLETED` bookings **in that club** and needs a verified email. One no-show in the last 180 days removes it.
3. When the email is verified, guest bookings with that same email become part of the account. Never before verifying: otherwise anyone could take over someone else's bookings.
4. A slot alert needs a verified email and a taken or held slot in the future. Up to 10 active per person.
5. When a slot is freed, everybody who asked is told at once, and the email says that whoever books first gets it. There is no queue and nothing is reserved. Each alert is sent once.
6. "Book again" opens the club page with the same court, weekday and hour, in the next date available.

## Where it shows

- Club page, on days 8 to 14 for guests: "Con tu cuenta podés reservar desde hoy."
- Confirmation: "Creá tu cuenta con este mail y la próxima reservás en dos toques."
- Never as a dialog that interrupts.

## Acceptance criteria

- **AC-09-01** Given 5 completed bookings and no no-show, then availability and booking use the reduced deposit.
- **AC-09-02** Given the same with a no-show 30 days ago, then the normal deposit.
- **AC-09-03** Given the option turned off, then everyone has the normal deposit.
- **AC-09-04** Given a guest booking and an account with that email not verified, then it is not in "My bookings"; after verifying, it is.
- **AC-09-05** Given 3 people with an alert, when the booking is cancelled, then 3 emails, one each, also if the slot is freed again.
- **AC-09-06** Given a hold that expires, then alerts are sent as with a cancellation.
- **AC-09-07** A user cannot see or delete someone else's alerts or bookings.
