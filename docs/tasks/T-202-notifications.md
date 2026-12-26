# T-202. Emails and reminders

| | |
|---|---|
| Phase | 2 |
| Specs | [05](../specs/05-notifications.md) |
| Depends on | T-108 |
| Unblocks | T-208 |
| Model | standard |
| Size | M |
| Branch | `feature/T-202-notifications` |

## Owns

You may create and edit only these paths:

- `backend/src/main/java/com/courtbooking/notification/**`
- `backend/src/test/java/com/courtbooking/notification/**`
- `backend/src/main/resources/mail/**`

## Do

1. Sending job, listeners for the events and all templates in both languages (HTML and text).
2. .ics attachment.
3. Tests against Mailpit in a container.
4. Remove the tokens of finished messages (rule 10), with a test for each final status.
5. The event of the refund made from the provider's panel comes from T-201, which runs at the same time: agree its name with the orchestrator before starting.

## Acceptance criteria

Each one has a test with its id in the name.

- **AC-05-01** Given the transaction of a booking is rolled back, then there is no message.
- **AC-05-02** Given the mail server is down, then the booking is confirmed and the email goes out later.
- **AC-05-03** Given a cancelled booking, then its reminder is not sent.
- **AC-05-04** Given a booking in English, then subject and body are in English and the hour is the club's.
- **AC-05-05** Every template has both languages, and a test renders all of them with sample data.
- **AC-05-06** Names with HTML (`<script>`) are escaped.
- **AC-05-07** The `.ics` opens with the right time on a phone in another time zone.
- **AC-05-08** Given a deposit returned from the provider's panel, then each owner of the club and the player get one email each, also with repeated notifications. Both say which booking it was and that it is still confirmed; the one of the player also says the amount.

## Verify

Run it and paste the result in the pull request.

- [ ] `cd backend && ./mvnw verify`
- [ ] Look at each email in Mailpit, at phone width, in both languages. Screenshots in the PR.
- [ ] The *Definition of done* in `AGENTS.md`
