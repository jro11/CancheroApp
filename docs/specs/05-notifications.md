# Spec 05. Emails and reminders

**Goal.** The right email, once, in the right language, without slowing down or breaking the booking.

## Rules

1. Nobody sends an email directly. The change and its message are saved in the same transaction (`outbox_message`); a job sends it.
2. `dedupe_key` is unique. Producing the same message twice is not an error, it is ignored.
3. The job takes due messages with `FOR UPDATE SKIP LOCKED`. Retries after 1, 5, 30 minutes, 2 and 12 hours; then `DEAD` and an error in the log.
4. The reminder is scheduled when the booking is confirmed, with `available_at = starts_at − 24 h`. If less than 26 hours are left, there is no reminder.
5. **Before sending, check it still makes sense.** A reminder for a cancelled booking becomes `DISCARDED`.
6. The language is `booking.locale` for players and `app_user.locale` for the team.
7. Hours in the club's time zone, with the weekday.
8. With the demo enabled, messages are stored and never sent.
9. HTML and plain text versions. HTML that works without images, with one main button, 600 px at most.
10. A message to verify an email or reset a password carries its token in `payload` while it waits. When it becomes `SENT`, `DEAD` or `DISCARDED`, the token and its link are removed from the row.

## Messages

| Type | To | When | Dedupe key |
|---|---|---|---|
| `verify-email` | User | Registration, resend | token id |
| `reset-password` | User | Request | token id |
| `booking-confirmed` | Player | Confirmed. Hour, court, address with a map link, balance to pay at the club, cancellation deadline, manage link, `.ics` attached | booking id |
| `booking-link` | Player | Asked for the manage link again | request id |
| `booking-reminder` | Player | 24 h before | booking id |
| `booking-cancelled` | Player | Cancelled after it was confirmed. Says who cancelled and whether there is a refund | booking id |
| `late-payment-refunded` | Player | Paid late and the slot was gone | booking id |
| `refund-succeeded` | Player | Refund completed. If the club made it from the provider's panel and the booking is still confirmed, it says so, with the phone of the club for any question: the player must not believe it was cancelled | refund id |
| `club-new-booking` | Owners | Online booking confirmed | booking id + user |
| `club-attention` | Owners | Refund failed, chargeback, deposit returned from the provider's panel. The last one says that the booking is still confirmed and how to cancel it | entity id |
| `account-expiring` | Registered player | 30 days before an unused account is deleted (spec 11). Says the date and that logging in is enough to keep it | user id + date |
| `slot-freed` | Registered player | Spec 09 | alert id |

## Acceptance criteria

- **AC-05-01** Given the transaction of a booking is rolled back, then there is no message.
- **AC-05-02** Given the mail server is down, then the booking is confirmed and the email goes out later.
- **AC-05-03** Given a cancelled booking, then its reminder is not sent.
- **AC-05-04** Given a booking in English, then subject and body are in English and the hour is the club's.
- **AC-05-05** Every template has both languages, and a test renders all of them with sample data.
- **AC-05-06** Names with HTML (`<script>`) are escaped.
- **AC-05-07** The `.ics` opens with the right time on a phone in another time zone.
- **AC-05-08** Given a deposit returned from the provider's panel, then each owner of the club and the player get one email each, also with repeated notifications. Both say which booking it was and that it is still confirmed; the one of the player also says the amount.
