# Spec 02. Clubs, courts, hours and prices

**Goal.** An owner describes the club once, and availability and prices follow from it.

## Rules

1. The public page finds the club by `slug`. An inactive club, or one that does not exist, is `NOT_FOUND`. Demo clubs never appear in `listClubs`.
2. A court has a sport and a slot length (60, 90 or 120 min). Changing the slot length affects future availability only; existing bookings keep their time.
3. Courts are never deleted. An inactive court disappears for players and keeps its history and future bookings in the agenda.
4. Opening hours are one range per weekday. No range means closed. The end may pass midnight, up to 06:00 (minute 1800).
5. **Price of a slot** = the rule that matches its weekday and start minute, chosen in this order: higher `priority`; then a rule for that court over a rule for all courts; then the shorter time range; then the lowest `id`, so the result is always the same. The weekday is that of the club day the slot belongs to, also after midnight.
6. A slot without any matching rule cannot be booked and is not shown.
7. **Deposit** = `price × deposit_percent / 100`, rounded up to a whole peso (100 cents) and never above the price.
8. A new price or rule never changes an existing booking. Price, deposit and the moment until which cancelling returns the deposit are copied into the booking when it is created.
9. The policy is validated as in the schema: the window for registered players is at least the guests' one, and the reduced deposit is at most the normal one.
10. A club always has at least one `OWNER`.
11. Changes to settings, prices and team are written to `audit_log`.

## Seed data

A repeatable `dev` seed: "Club Demo", the same club as in the contract examples, with its courts, hours and prices, plus `owner@example.com`, `staff@example.com` and `player@example.com`, all with the password `demo-password`. A second club, "Club Norte", exists to test isolation. The seed never runs with the `prod` profile.

## Acceptance criteria

- **AC-02-01** Given a general rule and one with higher priority for Friday from 18:00, when asking for the price of Friday 19:30, then it is the second one.
- **AC-02-02** Given two rules with the same priority, one for the court and one general, then the court's one wins.
- **AC-02-03** Given a price of 32,050.00 and 30 %, then the deposit is 9,615.00; given 32,051.00, then 9,616.00.
- **AC-02-04** Given a price change, then bookings created before keep price and deposit.
- **AC-02-05** Given the only owner, when removing them, then `LAST_OWNER`.
- **AC-02-06** Given a court of club A, when used in a price rule of club B, then it is rejected.
- **AC-02-07** Given a court is deactivated, then players no longer see it and its future bookings remain in the agenda.
- **AC-02-08** Given a closing time of 01:30, then a slot from 00:00 to 01:30 belongs to the previous day and uses that day's price.
