# 00. Vision and scope

## Name

The product is called **Doble Pared** and its domain is `doblepared.com.ar`. In padel, a *doble pared* is a shot where the ball bounces off two walls.

## Problem

Small padel and 5-a-side clubs take bookings over WhatsApp. Someone has to answer every message, two people end up with the same court, and players book and do not show up because it costs them nothing.

## Product

- **Player:** opens the club's link on the phone, sees what is free, pays a deposit, done. No account needed.
- **Club:** sees the day at a glance, adds phone bookings, blocks courts, and stops losing money to no-shows.

The one thing it must never get wrong: **a court is never sold twice, and nobody pays for a slot they do not get.**

## Users

| User | Device | Wants |
|---|---|---|
| Guest player | Phone, from a WhatsApp link | Book in under a minute |
| Registered player | Phone | Book again without typing, and get better conditions |
| Club staff | Desktop or tablet at the counter, phone on the move | See and change today's agenda |
| Club owner | Desktop | Set courts, hours, prices and policy; see how the club is doing |
| Visitor from a job application | Desktop | Understand and try the product in two minutes, without registering |

## Scope of version 1

1. Public club page with live availability, in Spanish and English.
2. Booking as a guest or registered player, with a deposit through Mercado Pago.
3. Cancellation with automatic refund according to the club's policy.
4. Confirmation and reminder emails.
5. Admin panel: agenda, manual bookings, blocks, recurring bookings, courts, hours, prices, team, statistics.
6. Benefits for registered players.
7. Several clubs in one installation, fully isolated from each other.
8. A demo where each visitor gets a private club.

## Out of scope for version 1

Say no to these, even if they look easy:

- Native apps. The site is an installable PWA.
- WhatsApp messages sent by the system. Only `wa.me` links.
- Finding players for a match, tournaments, rankings, chat, reviews.
- Splitting the payment between players.
- Selling drinks or renting rackets.
- Electronic invoices (ARCA).
- Clubs signing up on their own. We create them.
- Each club's own Mercado Pago account. The code is ready for it (see below); the connection flow comes later.
- Points or a free match after ten bookings.

## Before a second real club

Version 1 collects with **one** Mercado Pago account. That is fine for a demo or for one club using its own account. Collecting on behalf of several clubs means holding other people's money, with tax and legal consequences. Before a second paying club goes live, build the Mercado Pago OAuth connection so each club receives its own payments.

## Success

- A player with the link books in under 60 seconds on a phone.
- Zero double bookings, proven by a concurrency test that runs in CI.
- Every payment ends in exactly one of: confirmed booking, or refund.
- Lighthouse on the public club page, mobile: Performance 90 or more, Accessibility 95 or more.
- One real club uses it for four weeks, or the case study explains honestly what happened instead.
