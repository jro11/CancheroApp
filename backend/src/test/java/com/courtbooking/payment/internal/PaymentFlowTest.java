package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.payment.Checkout;
import com.courtbooking.payment.NewPayment;
import com.courtbooking.payment.PaymentApproved;
import com.courtbooking.payment.PaymentChargedBack;
import com.courtbooking.payment.PaymentRejected;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.RefundSucceeded;
import com.courtbooking.payment.internal.fake.FakeGateway.Operation;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.Ids;
import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.transaction.IllegalTransactionStateException;

class PaymentFlowTest extends PaymentTest {

    // ── opening and checking out ──

    @Test
    void aPaymentBelongsToTheTransactionOfItsBooking() {
        Held held = open();

        assertThatThrownBy(() -> payments.open(new NewPayment(held.bookingId(), held.clubId(), AMOUNT, "ARS")))
                .isInstanceOf(IllegalTransactionStateException.class);
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
        assertThat(column("payment", "club_id", "id", held.paymentId())).isEqualTo(held.clubId().toString());
    }

    @Test
    void theDatabaseRejectsAPaymentWithTheClubOfAnotherBooking() {
        UUID own = data.club().insert();
        UUID other = data.club().insert();
        UUID bookingId = data.booking(own, data.court(own).insert()).insert();

        assertThatThrownBy(() -> transaction.executeWithoutResult(status ->
                payments.open(new NewPayment(bookingId, other, AMOUNT, "ARS"))))
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasStackTraceContaining("payment_booking_id_club_id_fkey");
        assertThat(count("payment")).isZero();
    }

    @Test
    void checkingOutAgainGivesTheSameOrder() {
        Held held = open();

        Checkout first = payments.checkout(held.paymentId(), DETAILS);
        Checkout second = payments.checkout(held.paymentId(), DETAILS);

        assertThat(second).isEqualTo(first);
        assertThat(first.url()).isEqualTo("/dev/checkout/" + first.providerOrderId() + "?reference=K7M2QX9P");
        assertThat(provider.calls(Operation.CREATE)).isEqualTo(1);
        assertThat(payments.ofBooking(held.bookingId()))
                .map(PaymentView::checkoutUrl).contains(first.url());
    }

    @Test
    void checkoutIsNeverCalledInsideATransaction() {
        Held held = open();

        assertThatThrownBy(() -> transaction.execute(status -> payments.checkout(held.paymentId(), DETAILS)))
                .isInstanceOf(IllegalTransactionStateException.class);
        assertThat(provider.calls(Operation.CREATE)).isZero();
    }

    @Test
    void checkoutFailsWithItsCodeWhenTheProviderIsDown() {
        Held held = open();
        provider.failNext(Operation.CREATE, 1);

        assertThatThrownBy(() -> payments.checkout(held.paymentId(), DETAILS))
                .isInstanceOfSatisfying(ApiException.class,
                        error -> assertThat(error.code()).isEqualTo(ErrorCode.PAYMENT_PROVIDER_UNAVAILABLE));
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
    }

    @Test
    void anOrderWhoseAnswerWasLostIsLookedUpAndUsed() {
        Held held = open();
        provider.loseNextAnswer(Operation.CREATE);

        Checkout checkout = payments.checkout(held.paymentId(), DETAILS);

        assertThat(column("payment", "provider_order_id", "id", held.paymentId()))
                .isEqualTo(checkout.providerOrderId());
        assertThat(provider.calls(Operation.FIND)).isEqualTo(1);
    }

    @Test
    void aPaymentWhoseProcessDiedBeforeSavingTheOrderIsStillConfirmed() {
        Held held = open();
        provider.afterCall(Operation.CREATE, () -> {
            throw new ProcessDied();
        });
        assertThatThrownBy(() -> payments.checkout(held.paymentId(), DETAILS)).isInstanceOf(ProcessDied.class);
        String orderId = provider
                .findOrder(new ClubId(held.clubId()), held.paymentId().toString(), clock.instant())
                .orElseThrow().id();
        // The player pays; the notification is of an order nobody knows.
        checkoutPage.resolve(orderId, true);
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);

        clock.advance(Duration.ofMinutes(2));
        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(column("payment", "provider_order_id", "id", held.paymentId())).isEqualTo(orderId);
        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
    }

    // ── notifications ──

    @Test
    void ac_04_01_theSameNotificationFiveTimesConfirmsOnceAndSendsOneEmail() {
        Held held = checkedOut();
        checkoutPage.sendCopies(5);

        checkoutPage.resolve(held.orderId(), true);

        assertThat(booking.received(PaymentApproved.class)).containsExactly(new PaymentApproved(held.bookingId()));
        assertThat(count("outbox_message")).isEqualTo(1);
        assertThat(count("payment_webhook_event")).isEqualTo(5);
    }

    @RepeatedTest(10)
    void ac_04_01_theSameNotificationFiveTimesInParallelConfirmsOnceAndSendsOneEmail() {
        Held held = checkedOut();
        provider.resolve(held.orderId(), true);
        // All five have read "paid" before any of them writes: the lock decides alone.
        CyclicBarrier allRead = new CyclicBarrier(5);
        provider.afterCall(Operation.GET, () -> await(allRead));

        atOnce(5, () -> {
            notifications.receive(held.orderId(), "order.processed", "{}");
            return null;
        });

        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
        assertThat(count("outbox_message")).isEqualTo(1);
        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    void ac_04_03_aBodyThatSaysProcessedDoesNotConfirmAnOrderStillCreated() {
        Held held = checkedOut();

        notifications.receive(held.orderId(), "order.processed", """
                {"action": "order.processed", "data": {"id": "%s", "status": "processed"}}
                """.formatted(held.orderId()));

        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
        assertThat(booking.received(PaymentApproved.class)).isEmpty();
        assertThat(count("outbox_message")).isZero();
    }

    @Test
    void ac_04_04_theJobConfirmsWhenTheNotificationNeverArrives() {
        Held held = checkedOut();
        checkoutPage.sendCopies(0);
        checkoutPage.resolve(held.orderId(), true);
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);

        clock.advance(Duration.ofMinutes(2));
        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentApproved.class)).containsExactly(new PaymentApproved(held.bookingId()));
        assertThat(count("outbox_message")).isEqualTo(1);
    }

    @ParameterizedTest
    @CsvSource({"100, ARS", "720001, ARS", "720000, USD"})
    void ac_04_05_anApprovedPaymentOfAnotherAmountIsRefundedAndNotConfirmed(long amount, String currency) {
        Held held = checkedOut();
        provider.changeAmount(held.orderId(), amount, currency);
        checkoutPage.sendCopies(3);

        checkoutPage.resolve(held.orderId(), true);
        refunds.run();

        assertThat(booking.received(PaymentApproved.class)).isEmpty();
        assertThat(booking.received(PaymentRejected.class)).containsExactly(new PaymentRejected(held.bookingId()));
        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
        assertThat(count("outbox_message")).isZero();
        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(refundColumn(held, "reason")).isEqualTo("AMOUNT_MISMATCH");
        assertThat(refundColumn(held, "amount_cents")).isEqualTo(String.valueOf(amount));
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
    }

    @Test
    void ac_04_07_notificationsInTheWrongOrderLeaveThePaymentPaid() {
        Held held = paid();
        // The "created" notification arrives last, and even a stale answer says so.
        provider.change(held.orderId(), OrderStatus.PENDING);

        notifications.receive(held.orderId(), "order.created", "{}");

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentRejected.class)).isEmpty();
    }

    @ParameterizedTest
    @EnumSource(value = OrderStatus.class, names = {"FAILED", "EXPIRED"})
    void anAnswerThatOvertakesTheApprovalDoesNotUndoIt(OrderStatus stale) {
        Held held = paid();
        provider.change(held.orderId(), stale);

        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentRejected.class)).isEmpty();
    }

    @Test
    void aDelayedNotificationAfterTheJobChangesNothing() {
        Held held = checkedOut();
        checkoutPage.hold();
        checkoutPage.resolve(held.orderId(), true);
        clock.advance(Duration.ofMinutes(2));
        reconciliation.run();

        checkoutPage.release();

        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
        assertThat(count("outbox_message")).isEqualTo(1);
    }

    @ParameterizedTest
    @CsvSource({"FAILED, FAILED", "EXPIRED, EXPIRED"})
    void anOrderThatEndsWithoutMoneyRejectsTheBookingOnce(OrderStatus order, PaymentStatus expected) {
        Held held = checkedOut();
        provider.change(held.orderId(), order);

        processor.process(held.orderId());
        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(expected);
        assertThat(booking.received(PaymentRejected.class)).containsExactly(new PaymentRejected(held.bookingId()));
    }

    @ParameterizedTest
    @EnumSource(value = OrderStatus.class, names = {"FAILED", "EXPIRED"})
    void moneyThatArrivesAfterARejectionIsNotIgnored(OrderStatus first) {
        Held held = checkedOut();
        provider.change(held.orderId(), first);
        processor.process(held.orderId());

        provider.change(held.orderId(), OrderStatus.PAID);
        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
    }

    @Test
    void anOrderRefundedAtTheProviderBeforeItWasSeenPaidReleasesTheBooking() {
        Held held = checkedOut();
        provider.change(held.orderId(), OrderStatus.REFUNDED);

        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(booking.received(PaymentRejected.class)).hasSize(1);
        assertThat(booking.received(PaymentApproved.class)).isEmpty();
    }

    @Test
    void aChargebackIsPublishedOnce() {
        Held held = paid();
        provider.change(held.orderId(), OrderStatus.CHARGED_BACK);

        processor.process(held.orderId());
        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(PaymentStatus.CHARGED_BACK);
        assertThat(booking.received(PaymentChargedBack.class))
                .containsExactly(new PaymentChargedBack(held.paymentId(), held.bookingId()));
    }

    @Test
    void anUnknownStatusChangesNothing() {
        Held held = checkedOut();
        provider.change(held.orderId(), OrderStatus.UNKNOWN);

        processor.process(held.orderId());

        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
    }

    @Test
    void anOrderOfAnotherReferenceIsNeverAccepted() {
        Held held = checkedOut();
        provider.changeReference(held.orderId(), Ids.next().toString());

        checkoutPage.resolve(held.orderId(), true);

        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
        assertThat(booking.received(PaymentApproved.class)).isEmpty();
    }

    @Test
    void anUnknownOrderIsStoredAndIgnored() {
        notifications.receive("someone-elses-order", "order.processed", "{}");

        assertThat(jdbc.sql("SELECT count(*) FROM payment_webhook_event WHERE processed_at IS NOT NULL")
                .query(Long.class).single()).isEqualTo(1);
        assertThat(provider.calls(Operation.GET)).isZero();
    }

    @Test
    void aNotificationThatCannotBeProcessedIsNotedAndThrown() {
        Held held = checkedOut();
        provider.failNext(Operation.GET, 1);

        assertThatThrownBy(() -> notifications.receive(held.orderId(), null, "{}"))
                .isInstanceOf(PaymentGatewayException.class);

        assertThat(jdbc.sql("SELECT error FROM payment_webhook_event WHERE processed_at IS NULL")
                .query(String.class).single()).isEqualTo("PaymentGatewayException");
    }

    @Test
    void aListenerThatFailsUndoesTheChangeAndItIsAppliedAgainLater() {
        Held held = checkedOut();
        booking.onApproved(event -> {
            throw new IllegalStateException("booking is broken");
        });
        checkoutPage.resolve(held.orderId(), true);
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
        assertThat(count("outbox_message")).isZero();

        booking.reset();
        clock.advance(Duration.ofMinutes(2));
        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(count("outbox_message")).isEqualTo(1);
    }

    // ── reconciliation ──

    @Test
    void theJobAsksWithGrowingIntervals() {
        checkedOut();

        clock.advance(Duration.ofMinutes(1));
        reconciliation.run();
        assertThat(provider.calls(Operation.GET)).isZero();

        clock.advance(Duration.ofMinutes(1));
        reconciliation.run();
        reconciliation.run();
        assertThat(provider.calls(Operation.GET)).isEqualTo(1);

        clock.advance(Duration.ofMinutes(4));
        reconciliation.run();
        assertThat(provider.calls(Operation.GET)).isEqualTo(1);

        clock.advance(Duration.ofMinutes(1));
        reconciliation.run();
        assertThat(provider.calls(Operation.GET)).isEqualTo(2);
    }

    @RepeatedTest(10)
    void twoProcessesAtOnceAskOnce() {
        checkedOut();
        clock.advance(Duration.ofMinutes(2));

        atOnce(2, () -> {
            reconciliation.run();
            return null;
        });

        assertThat(provider.calls(Operation.GET)).isEqualTo(1);
    }

    @Test
    void afterADayAnUnpaidPaymentExpires() {
        Held held = checkedOut();
        clock.advance(Duration.ofHours(24));

        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(booking.received(PaymentRejected.class)).hasSize(1);
    }

    @Test
    void afterADayAPaidOrderIsConfirmedInsteadOfExpired() {
        Held held = checkedOut();
        provider.resolve(held.orderId(), true);
        clock.advance(Duration.ofHours(25));

        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentRejected.class)).isEmpty();
    }

    @Test
    void aPaymentIsNotGivenUpWhileTheProviderDoesNotAnswer() {
        Held held = checkedOut();
        provider.failNext(Operation.GET, 1);
        clock.advance(Duration.ofHours(24));

        reconciliation.run();
        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);

        clock.advance(Duration.ofMinutes(60));
        reconciliation.run();
        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
    }

    @Test
    void afterADayAPaymentWhoseOrderTheProviderDoesNotHaveExpires() {
        Held held = checkedOut();
        // The provider forgot it, as the fake does when the application restarts.
        provider.reset();
        clock.advance(Duration.ofHours(24));

        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
    }

    @Test
    void afterADayAPaymentThatNeverReachedTheProviderExpires() {
        Held held = open();
        clock.advance(Duration.ofHours(24));

        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
    }

    @Test
    void onePaymentThatFailsDoesNotStopTheOthers() {
        Held first = checkedOut();
        Held second = checkedOut();
        provider.resolve(first.orderId(), true);
        provider.resolve(second.orderId(), true);
        provider.failNext(Operation.GET, 1);
        clock.advance(Duration.ofMinutes(2));

        reconciliation.run();

        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
    }

    // ── the return page ──

    @Test
    void readingAnOpenBookingAsksTheProviderAtMostEveryFiveSeconds() {
        Held held = checkedOut();

        payments.checkIfStale(held.bookingId());
        clock.advance(Duration.ofSeconds(4));
        payments.checkIfStale(held.bookingId());
        assertThat(provider.calls(Operation.GET)).isEqualTo(1);

        provider.resolve(held.orderId(), true);
        clock.advance(Duration.ofSeconds(1));
        payments.checkIfStale(held.bookingId());

        assertThat(provider.calls(Operation.GET)).isEqualTo(2);
        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
    }

    @RepeatedTest(10)
    void manyReadersAtOnceAskTheProviderOnce() {
        Held held = checkedOut();

        atOnce(5, () -> {
            payments.checkIfStale(held.bookingId());
            return null;
        });

        assertThat(provider.calls(Operation.GET)).isEqualTo(1);
    }

    @Test
    void readingABookingDoesNotFailWhenTheProviderDoes() {
        Held held = checkedOut();
        provider.failNext(Operation.GET, 1);

        payments.checkIfStale(held.bookingId());

        assertThat(status(held)).isEqualTo(PaymentStatus.CREATED);
    }

    @Test
    void theViewOfABookingIsEmptyWithoutAPayment() {
        assertThat(payments.ofBooking(Ids.next())).isEmpty();
    }
}
