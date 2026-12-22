package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.api.model.RefundStatus;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.RefundFailed;
import com.courtbooking.payment.RefundReason;
import com.courtbooking.payment.RefundSucceeded;
import com.courtbooking.payment.RefundView;
import com.courtbooking.payment.internal.fake.FakeGateway.Operation;
import java.time.Duration;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.IllegalTransactionStateException;

class RefundTest extends PaymentTest {

    private static final List<Duration> BACKOFF = List.of(Duration.ofMinutes(1), Duration.ofMinutes(5),
            Duration.ofMinutes(30), Duration.ofHours(2), Duration.ofHours(12));

    @Test
    void aRefundBelongsToTheTransactionOfItsReason() {
        Held held = paid();

        assertThatThrownBy(() -> payments.requestFullRefund(held.bookingId(), RefundReason.CLUB_CANCELLED))
                .isInstanceOf(IllegalTransactionStateException.class);
        transaction.executeWithoutResult(status -> {
            payments.requestFullRefund(held.bookingId(), RefundReason.CLUB_CANCELLED);
            status.setRollbackOnly();
        });

        assertThat(count("refund")).isZero();
    }

    @Test
    void nothingIsRefundedWhenNothingWasPaid() {
        Held held = checkedOut();

        request(held);
        refunds.run();

        assertThat(count("refund")).isZero();
        assertThat(provider.calls(Operation.REFUND)).isZero();
    }

    @Test
    void aPaidBookingIsRefundedInFullOnce() {
        Held held = paid();
        request(held);
        request(held);

        refunds.run();
        request(held);
        refunds.run();

        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(provider.calls(Operation.REFUND)).isEqualTo(1);
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(booking.received(RefundSucceeded.class))
                .containsExactly(new RefundSucceeded(refundId(held), held.bookingId()));
        RefundView refund = payments.ofBooking(held.bookingId()).flatMap(PaymentView::refund).orElseThrow();
        assertThat(refund.status()).isEqualTo(RefundStatus.SUCCEEDED);
        assertThat(refund.amountCents()).isEqualTo(AMOUNT);
        assertThat(refund.completedAt()).contains(clock.instant());
    }

    @RepeatedTest(10)
    void twoCancellationsAtOnceMakeOneRefund() {
        Held held = paid();

        atOnce(2, () -> {
            request(held);
            return null;
        });

        assertThat(count("refund")).isEqualTo(1);
    }

    @Test
    void ac_04_06_theThirdAttemptSucceedsWithTheSameKey() {
        Held held = paid();
        request(held);
        provider.failNext(Operation.REFUND, 2);

        refunds.run();
        clock.advance(Duration.ofMinutes(1));
        refunds.run();
        assertThat(refundColumn(held, "status")).isEqualTo("PENDING");
        clock.advance(Duration.ofMinutes(5));
        refunds.run();

        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
        assertThat(refundColumn(held, "attempts")).isEqualTo("3");
        UUID key = refundId(held);
        assertThat(provider.refundKeys()).containsExactly(key, key, key);
        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
        assertThat(booking.received(RefundFailed.class)).isEmpty();
    }

    @Test
    void aRefundWaitsLongerAfterEachFailureAndIsGivenUpAfterTheSixth() {
        Held held = paid();
        request(held);
        provider.failNext(Operation.REFUND, 100);

        refunds.run();
        for (Duration wait : BACKOFF) {
            int calls = provider.calls(Operation.REFUND);
            clock.advance(wait.minusSeconds(1));
            refunds.run();
            assertThat(provider.calls(Operation.REFUND)).as("before %s", wait).isEqualTo(calls);
            clock.advance(Duration.ofSeconds(1));
            refunds.run();
            assertThat(provider.calls(Operation.REFUND)).as("after %s", wait).isEqualTo(calls + 1);
        }
        clock.advance(Duration.ofDays(3));
        refunds.run();

        assertThat(provider.calls(Operation.REFUND)).isEqualTo(6);
        assertThat(refundColumn(held, "status")).isEqualTo("FAILED");
        assertThat(refundColumn(held, "last_error")).contains("Fake failure");
        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(RefundFailed.class))
                .containsExactly(new RefundFailed(refundId(held), held.bookingId()));
    }

    @Test
    void aProcessThatDiesBetweenAskingAndSavingDoesNotRefundTwice() {
        Held held = paid();
        request(held);
        provider.afterCall(Operation.REFUND, () -> {
            throw new ProcessDied();
        });
        assertThatThrownBy(refunds::run).isInstanceOf(ProcessDied.class);
        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(refundColumn(held, "status")).isEqualTo("PENDING");
        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);

        // Another process: it leaves the claim alone until it runs out.
        provider.afterCall(Operation.REFUND, () -> { });
        refunds.run();
        assertThat(provider.calls(Operation.REFUND)).isEqualTo(1);
        clock.advance(RefundSender.LEASE);
        refunds.run();

        UUID key = refundId(held);
        assertThat(provider.refundKeys()).containsExactly(key, key);
        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
    }

    @Test
    void aRefundWhoseAnswerIsLostIsNotMadeTwice() {
        Held held = paid();
        request(held);
        provider.loseNextAnswer(Operation.REFUND);

        refunds.run();
        clock.advance(Duration.ofMinutes(1));
        refunds.run();

        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
    }

    @Test
    void aNotificationCompletesARefundWhoseAnswerWasLost() {
        Held held = paid();
        request(held);
        provider.loseNextAnswer(Operation.REFUND);
        refunds.run();

        processor.process(held.orderId());
        clock.advance(Duration.ofDays(1));
        refunds.run();

        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(provider.calls(Operation.REFUND)).isEqualTo(1);
        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
    }

    @RepeatedTest(10)
    void twoProcessesAtOnceSendARefundOnce() {
        Held held = paid();
        request(held);

        atOnce(2, () -> {
            refunds.run();
            return null;
        });

        assertThat(provider.calls(Operation.REFUND)).isEqualTo(1);
        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
    }

    @RepeatedTest(10)
    void theJobAndANotificationAtOnceSucceedTheRefundOnce() {
        Held held = paid();
        request(held);
        CyclicBarrier refunded = new CyclicBarrier(2);
        CyclicBarrier read = new CyclicBarrier(2);
        // Both know the money is back before either saves it.
        provider.afterCall(Operation.REFUND, () -> {
            await(refunded);
            await(read);
        });
        provider.afterCall(Operation.GET, () -> await(read));
        Thread job = Thread.ofPlatform().start(refunds::run);
        await(refunded);

        processor.process(held.orderId());
        join(job);

        assertThat(booking.received(RefundSucceeded.class)).hasSize(1);
        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
    }

    @Test
    void aLatePaymentCanBeRefundedByTheListenerOfItsApproval() {
        Held held = checkedOut();
        booking.onApproved(event -> payments.requestFullRefund(event.bookingId(), RefundReason.LATE_PAYMENT));

        checkoutPage.resolve(held.orderId(), true);
        refunds.run();

        assertThat(refundColumn(held, "reason")).isEqualTo("LATE_PAYMENT");
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(provider.timesRefunded(held.orderId())).isEqualTo(1);
    }

    private void request(Held held) {
        transaction.executeWithoutResult(status ->
                payments.requestFullRefund(held.bookingId(), RefundReason.CUSTOMER_CANCELLED));
    }

    private UUID refundId(Held held) {
        return UUID.fromString(refundColumn(held, "id"));
    }

    private static void join(Thread thread) {
        try {
            thread.join(Duration.ofSeconds(30));
        } catch (InterruptedException exception) {
            throw new AssertionError(exception);
        }
        assertThat(thread.isAlive()).isFalse();
    }
}
