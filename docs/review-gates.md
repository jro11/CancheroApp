# Review gates

At the end of each phase the owner stops, tries the product and answers some questions **without looking and without AI**. If an answer does not come out, read that part of the code before continuing. In an interview these are the questions that will be asked.

## Gate 0. Foundations

**Try**
- [ ] A new clone runs by following only the README.
- [ ] `/dev/ui` looks like something you would show, on phone and desktop.
- [ ] Changing the language leaves nothing untranslated.
- [ ] A change in the contract that nobody follows breaks the build.

**Look at the code:** one complete module of the backend and one component of the frontend. Everything that comes later will look like this. This is the cheap moment to change the style.

**Answer**
1. Why is this one application and not microservices, if you know how to build them?
2. What does the project gain by writing the contract before the code?
3. Where does the session live, and why not a JWT in `localStorage`?

## Gate 1. A player can book

**Try**
- [ ] Book, pay and cancel on your own phone, against the demo environment. Without a VM yet: in a browser on the local machine, at phone size, and repeat it on the phone after the first deployment.
- [ ] Two windows, same slot, at the same time.
- [ ] Start paying, wait for the hold to expire, and then pay.
- [ ] Reject the payment and book again.
- [ ] Turn the backend off in the middle of a payment, and on again.

**Look at the code:** creation of a booking, reaction to a late payment, `PaymentProcessor`. Line by line.

**Answer**
1. Two people press "Pagar" on the same slot in the same millisecond. What happens, step by step?
2. If the constraint already prevents overlaps, what is the lock for? And the other way round?
3. Someone pays 30 seconds after the hold expired. What happens to their money in each case?
4. Why is the provider not called inside the transaction?
5. What does the `Idempotency-Key` solve that disabling the button does not?

## Gate 2. A club can work with it

**Try**
- [ ] A complete payment with Mercado Pago in the sandbox, with its refund.
- [ ] Set up a club from nothing without help.
- [ ] Work through an invented busy day with the agenda, on a computer and on a phone.
- [ ] Read each email on your phone.
- [ ] With a user of club A, ask for data of club B.

**If you can, show it to someone who runs a club.** Watch without explaining. What they do not find is worth more than their opinion.

**Answer**
1. A false notification arrives saying "paid". Why does nothing happen?
2. The real notification never arrives. How does the booking get confirmed?
3. The mail server is down for an hour. What is lost?
4. How do you know, for every admin operation, that one club cannot see another's data?
5. How does the player's page find out that someone took a slot?

## Gate 3. What makes it stand out

**Try**
- [ ] Open the demo in a private window and do both journeys.
- [ ] Give the link to two people at once.
- [ ] Compare the statistics with a query by hand.
- [ ] Read the logs of a whole journey looking for personal data.

**Answer**
1. How does each visitor have their own demo, and what did it cost to build?
2. Why is a guest's old booking attached only after verifying the email?
3. What would you change to run two instances of the backend?

## Gate 4. Ready to show

**Try**
- [ ] Someone who does not program books and tells you what the page does.
- [ ] Someone who programs follows the README without asking.
- [ ] Lighthouse and the load numbers are those in the README.
- [ ] The whole journey with the keyboard.
- [ ] The backup was restored.

**Write yourself, without AI:** the case study. What was hard, what you would do differently, and which part each AI wrote and how you checked it.

**Answer**
1. Tell the project in one minute, starting with the problem.
2. What was the most serious defect, and how was it found?
3. What does it not do, and why did you decide that?
4. How many bookings per second can it take, and what gives way first?
