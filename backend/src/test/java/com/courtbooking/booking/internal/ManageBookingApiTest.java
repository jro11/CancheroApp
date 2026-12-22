package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.booking.BookingCancelled;
import com.courtbooking.booking.BookingReader;
import com.courtbooking.booking.BookingView;
import com.courtbooking.booking.CancelledBy;
import com.courtbooking.payment.RefundReason;
import com.courtbooking.shared.ApiException;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;

class ManageBookingApiTest extends BookingScenario {

    private static final Instant SIX_PM = tomorrowAt("18:00");

    @Autowired
    private BookingReader reader;

    @Test
    void showsAPendingBookingWithItsCheckout() {
        Held held = hold(SIX_PM);

        Answer answer = view(held);

        assertThat(answer.status()).isEqualTo(200);
        assertThat(answer.<String>read("$.status")).isEqualTo("PENDING_PAYMENT");
        assertThat(answer.<String>read("$.club.slug")).isEqualTo(SLUG);
        assertThat(answer.<String>read("$.club.timezone")).isEqualTo("America/Argentina/Cordoba");
        assertThat(answer.<String>read("$.court.name")).isEqualTo("Cancha 1");
        assertThat(answer.<String>read("$.startsAt")).isEqualTo("2027-01-09T21:00:00Z");
        assertThat(answer.<String>read("$.checkoutUrl")).startsWith("/dev/checkout/");
        assertThat(answer.<String>read("$.holdExpiresAt")).isEqualTo("2027-01-08T15:10:00Z");
        assertThat(answer.<String>read("$.refundableUntil")).isEqualTo("2027-01-08T21:00:00Z");
        assertThat(answer.<Boolean>read("$.canCancel")).isFalse();
    }

    @Test
    void askingForAPendingBookingChecksItsPayment() {
        Held held = hold(SIX_PM);
        payments.onStaleCheck = this::approve;

        Answer answer = view(held);
        view(held);

        assertThat(answer.<String>read("$.status")).isEqualTo("CONFIRMED");
        assertThat(answer.<String>read("$.checkoutUrl")).isNull();
        assertThat(answer.<String>read("$.holdExpiresAt")).isNull();
        assertThat(answer.<Boolean>read("$.canCancel")).isTrue();
        // Once paid, there is nothing left to ask the provider.
        assertThat(payments.staleChecks).hasValue(1);
    }

    @Test
    void theBookingIsStillShownWhenTheProviderCannotBeAsked() {
        Held held = hold(SIX_PM);
        payments.onStaleCheck = bookingId -> {
            throw new ApiException(ErrorCode.PAYMENT_PROVIDER_UNAVAILABLE);
        };

        assertThat(view(held).status()).isEqualTo(200);
    }

    @Test
    void theBookingIsStillShownWhenCheckingThePaymentBreaks() {
        Held held = hold(SIX_PM);
        payments.onStaleCheck = bookingId -> {
            throw new IllegalStateException("broken adapter");
        };

        assertThat(view(held).status()).isEqualTo(200);
    }

    @Test
    void theRegisteredOwnerNeedsNoToken() {
        UUID owner = data.user("player@example.com");
        UUID someoneElse = data.user("other@example.com");
        Answer created = send(bookingRequest(UUID.randomUUID(),
                body(court, SIX_PM, "Pablo", "player@example.com")).with(user(owner.toString())));
        String reference = created.read("$.reference");

        assertThat(send(get("/api/v1/bookings/{reference}", reference).with(user(owner.toString()))).status())
                .isEqualTo(200);
        assertThat(send(get("/api/v1/bookings/{reference}", reference).with(user(someoneElse.toString()))).status())
                .isEqualTo(404);
    }

    @Test
    void ac_03_11_theDepositComesBackUntilTheDeadline() {
        Held early = confirmed(at(TODAY.plusDays(2), "13:30"));
        Held onTime = confirmed(at(TODAY.plusDays(2), "18:00"));
        Held late = confirmed(at(TODAY.plusDays(2), "21:00"));

        clock.set(at(TODAY.plusDays(2), "13:30").minus(Duration.ofHours(25)));
        Answer twentyFiveHours = cancel(early);
        clock.set(at(TODAY.plusDays(2), "18:00").minus(Duration.ofHours(24)));
        Answer exactly = cancel(onTime);
        clock.set(at(TODAY.plusDays(2), "21:00").minus(Duration.ofHours(23)));
        Answer twentyThreeHours = cancel(late);

        assertThat(List.of(twentyFiveHours, exactly)).allSatisfy(answer -> {
            assertThat(answer.<String>read("$.status")).isEqualTo("CANCELLED");
            assertThat(answer.<String>read("$.cancelledBy")).isEqualTo("CUSTOMER");
            assertThat(answer.<Integer>read("$.refund.amountCents")).isEqualTo(720_000);
            assertThat(answer.<String>read("$.refund.status")).isEqualTo("PENDING");
        });
        assertThat(twentyThreeHours.<String>read("$.status")).isEqualTo("CANCELLED");
        assertThat(twentyThreeHours.<Object>read("$.refund")).isNull();
        assertThat(payments.refunds).containsExactly(
                new FakePayments.Refund(early.id(), RefundReason.CUSTOMER_CANCELLED),
                new FakePayments.Refund(onTime.id(), RefundReason.CUSTOMER_CANCELLED));
        assertThat(events.of(BookingCancelled.class)).extracting(BookingCancelled::refunded)
                .containsExactly(true, true, false);
    }

    @Test
    void cancellingAgainReturnsTheBookingAsItIs() {
        Held held = confirmed(at(TODAY.plusDays(3), "18:00"));
        Answer first = cancel(held);

        Answer second = cancel(held);

        assertThat(second).isEqualTo(first);
        assertThat(payments.refunds).hasSize(1);
        assertThat(events.of(BookingCancelled.class)).singleElement()
                .extracting(BookingCancelled::by).isEqualTo(CancelledBy.CUSTOMER);
    }

    @Test
    void onlyAConfirmedBookingThatHasNotStartedCanBeCancelled() {
        Held pending = hold(SIX_PM);
        Held rejected = hold(tomorrowAt("19:30"));
        reject(rejected.id());
        Held started = confirmed(at(TODAY, "18:00"));
        clock.set(at(TODAY, "18:00"));

        assertThat(List.of(cancel(pending), cancel(rejected), cancel(started))).allSatisfy(answer -> {
            assertThat(answer.status()).isEqualTo(409);
            assertThat(answer.code()).isEqualTo("CANCELLATION_NOT_ALLOWED");
        });
        assertThat(payments.refunds).isEmpty();
    }

    @Test
    void ac_03_12_aWrongTokenLooksLikeAReferenceThatDoesNotExist() {
        Held held = confirmed(SIX_PM);
        Held other = hold(tomorrowAt("19:30"));
        data.booking(club, court).block().between(tomorrowAt("09:00"), tomorrowAt("10:30")).insert();
        String block = jdbc.sql("SELECT reference FROM booking WHERE kind = 'BLOCK'").query(String.class).single();

        List<Answer> answers = List.of(
                view(new Held(held.id(), held.reference(), "wrong")),
                view(new Held(held.id(), held.reference(), other.token())),
                send(get("/api/v1/bookings/{reference}", held.reference())),
                view(new Held(held.id(), "ZZZZZZZZ", held.token())),
                view(new Held(held.id(), block, held.token())),
                cancel(new Held(held.id(), held.reference(), "wrong")),
                cancel(new Held(held.id(), "ZZZZZZZZ", held.token())));

        assertThat(answers).allSatisfy(answer -> {
            assertThat(answer.status()).isEqualTo(404);
            assertThat(answer.code()).isEqualTo("NOT_FOUND");
            assertThat(answer.body().replaceAll("\"(requestId|instance)\":\"[^\"]*\"", ""))
                    .isEqualTo(answers.getFirst().body().replaceAll("\"(requestId|instance)\":\"[^\"]*\"", ""));
        });
        assertThat(status(held.id())).isEqualTo("CONFIRMED");
    }

    @Test
    void ac_03_15_aReferenceAndEmailThatDoNotMatchSendNoEmail() {
        Held held = hold(SIX_PM);

        assertThat(resend(held.reference(), "someone@example.com").status()).isEqualTo(204);
        assertThat(resend("ZZZZZZZZ", "ana@example.com").status()).isEqualTo(204);
        assertThat(count("outbox_message")).isZero();
    }

    @Test
    void ac_03_15_aMatchingEmailGetsTheLinkAgain() {
        Held held = hold(SIX_PM);

        Answer first = resend(held.reference(), "ANA@example.com");
        Answer second = resend(held.reference(), "ana@example.com");

        assertThat(List.of(first, second)).allSatisfy(answer -> {
            assertThat(answer.status()).isEqualTo(204);
            assertThat(answer.body()).isEmpty();
        });
        // Two requests, two messages: the dedupe key is the one of the request.
        assertThat(jdbc.sql("""
                        SELECT type || '|' || recipient || '|' || locale || '|' || (payload->>'bookingId')
                        FROM outbox_message
                        """).query(String.class).list())
                .containsOnly("booking-link|ana@example.com|es|" + held.id()).hasSize(2);
    }

    @Test
    void readsABookingForOtherModules() {
        Held held = confirmed(SIX_PM);

        BookingView view = reader.get(held.id());

        assertThat(view.reference()).isEqualTo(held.reference());
        assertThat(view.customerEmail()).isEqualTo("ana@example.com");
        assertThat(view.locale()).isEqualTo(Locale.of("es"));
        assertThat(view.depositCents()).isEqualTo(DEPOSIT);
        assertThat(view.userId()).isEmpty();
        assertThat(view.refundableUntil()).isEqualTo(SIX_PM.minus(Duration.ofHours(24)));
        assertThat(reader.manageLink(held.id()))
                .isEqualTo("http://localhost:4200/reserva/" + held.reference() + "#" + held.token());
    }

    @Test
    void ac_03_16_aLongerDeadlineDoesNotMoveTheOneOfAnEarlierBooking() {
        Held held = confirmed(SIX_PM);
        Instant shown = SIX_PM.minus(Duration.ofHours(24));

        deadlineOfTheClub(48);

        assertThat(view(held).<String>read("$.refundableUntil")).isEqualTo(shown.toString());
        assertThat(reader.get(held.id()).refundableUntil()).isEqualTo(shown);
        // 30 hours before the start: in time for 24 hours, late for 48.
        assertThat(cancel(held).status()).isEqualTo(200);
        assertThat(payments.refunds)
                .containsExactly(new FakePayments.Refund(held.id(), RefundReason.CUSTOMER_CANCELLED));
    }

    @Test
    void ac_03_16_aShorterDeadlineDoesNotGiveARefundThatWasNotOffered() {
        Held held = confirmed(SIX_PM);

        deadlineOfTheClub(2);
        // 10 hours before the start.
        clock.advance(Duration.ofHours(20));

        assertThat(view(held).<String>read("$.refundableUntil"))
                .isEqualTo(SIX_PM.minus(Duration.ofHours(24)).toString());
        assertThat(cancel(held).status()).isEqualTo(200);
        assertThat(status(held.id())).isEqualTo("CANCELLED");
        assertThat(payments.refunds).isEmpty();
    }

    /** The club made it, so nobody was shown a moment: its rule of today applies. */
    @Test
    void ac_03_16_aBookingWithoutAStoredDeadlineFollowsTheRuleOfToday() {
        UUID manual = data.booking(club, court).between(SIX_PM, SIX_PM.plus(Duration.ofMinutes(90))).insert();

        deadlineOfTheClub(48);

        assertThat(reader.get(manual).refundableUntil()).isEqualTo(SIX_PM.minus(Duration.ofHours(48)));
    }

    private void deadlineOfTheClub(int hours) {
        jdbc.sql("UPDATE club SET cancellation_deadline_hours = :hours").param("hours", hours).update();
    }

    private Answer resend(String reference, String email) {
        return send(withCsrf(post("/api/v1/booking-links"))
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reference\": \"%s\", \"email\": \"%s\"}".formatted(reference, email)));
    }
}
