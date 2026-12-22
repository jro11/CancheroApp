package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.payment.PaymentApproved;
import com.courtbooking.payment.internal.fake.FakeGateway.Operation;
import java.time.Duration;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

/** The provider is answered before processing (spec 04), so what was not finished is our job. */
@ExtendWith(OutputCaptureExtension.class)
class NotificationRetryTest extends PaymentTest {

    @Test
    void lateMoneyIsNotLostWhenTheProviderDidNotAnswerItsNotification() {
        Held held = expiredThenPaid();
        provider.failNext(Operation.GET, 1);
        assertThatThrownBy(() -> receive(held)).isInstanceOf(PaymentGatewayException.class);

        runJobsHourly(60);

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
        assertThat(unfinished()).isZero();
    }

    @Test
    void lateMoneyIsNotLostWhenTheListenerOfItsApprovalFailed() {
        Held held = checkedOut();
        clock.advance(ReconciliationSchedule.LIFETIME);
        reconciliation.run();
        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
        provider.change(held.orderId(), OrderStatus.PAID);
        AtomicBoolean failing = new AtomicBoolean(true);
        booking.onApproved(event -> {
            if (failing.getAndSet(false)) {
                throw new IllegalStateException("The listener fails once");
            }
        });
        assertThatThrownBy(() -> receive(held)).isInstanceOf(IllegalStateException.class);
        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
        assertThat(count("refund")).isZero();

        runJobsHourly(60);

        // Applied again, and only that time it stayed: one email. The slot has started by now,
        // so booking answers the late money with a refund, once (spec 03).
        assertThat(booking.received(PaymentApproved.class)).hasSize(2);
        assertThat(count("outbox_message")).isEqualTo(1);
        assertThat(count("refund")).isOne();
        assertThat(refundColumn(held, "reason")).isEqualTo("LATE_PAYMENT");
        assertThat(refundColumn(held, "status")).isEqualTo("SUCCEEDED");
        assertThat(provider.timesRefunded(held.orderId())).isOne();
        assertThat(status(held)).isEqualTo(PaymentStatus.REFUNDED);
        assertThat(column("booking", "status", "id", held.bookingId())).isEqualTo("EXPIRED");
        assertThat(unfinished()).isZero();
    }

    @Test
    void aNotificationRecordedByAProcessThatDiedIsProcessed() {
        Held held = expiredThenPaid();
        notifications.record(held.orderId(), "payment.updated", "{}");

        clock.advance(ReconciliationSchedule.FIRST_CHECK);
        reconciliation.run();

        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        assertThat(unfinished()).isZero();
    }

    @Test
    void anUnfinishedNotificationIsProcessedAgainAtTheIntervalsOfTheReconciliation() {
        Held held = expiredThenPaid();
        provider.failNext(Operation.GET, 100);
        assertThatThrownBy(() -> receive(held)).isInstanceOf(PaymentGatewayException.class);

        for (int minutes : List.of(2, 5, 15, 60, 60)) {
            int calls = provider.calls(Operation.GET);
            clock.advance(Duration.ofMinutes(minutes).minusSeconds(1));
            reconciliation.run();
            assertThat(provider.calls(Operation.GET)).as("before %s min", minutes).isEqualTo(calls);
            clock.advance(Duration.ofSeconds(1));
            reconciliation.run();
            assertThat(provider.calls(Operation.GET)).as("after %s min", minutes).isEqualTo(calls + 1);
        }
    }

    @Test
    void aNotificationIsGivenUpAfter24HoursWithAnErrorThatNamesThePayment(CapturedOutput output) {
        Held held = expiredThenPaid();
        provider.failNext(Operation.GET, 1_000);
        assertThatThrownBy(() -> receive(held)).isInstanceOf(PaymentGatewayException.class);

        runJobsHourly(23);
        assertThat(unfinished()).isEqualTo(1);
        runJobsHourly(1);
        int calls = provider.calls(Operation.GET);
        runJobsHourly(48);

        assertThat(provider.calls(Operation.GET)).isEqualTo(calls);
        assertThat(unfinished()).isZero();
        assertThat(jdbc.sql("SELECT error FROM payment_webhook_event").query(String.class).single())
                .isEqualTo("Gave up: PaymentGatewayException");
        assertThat(output.getAll().lines().filter(line -> line.contains(" ERROR "))
                .filter(line -> line.contains(held.paymentId().toString())))
                .singleElement().asString()
                .contains("notification")
                .doesNotContain("@");
    }

    @RepeatedTest(10)
    void twoProcessesAtOnceProcessAnUnfinishedNotificationOnce() {
        Held held = expiredThenPaid();
        notifications.record(held.orderId(), "payment.updated", "{}");
        notifications.record(held.orderId(), "payment.updated", "{}");
        clock.advance(ReconciliationSchedule.FIRST_CHECK);
        int calls = provider.calls(Operation.GET);

        atOnce(2, () -> {
            reconciliation.run();
            return null;
        });

        assertThat(provider.calls(Operation.GET)).isEqualTo(calls + 1);
        assertThat(booking.received(PaymentApproved.class)).hasSize(1);
        assertThat(unfinished()).isZero();
    }

    private Held expiredThenPaid() {
        Held held = checkedOut();
        provider.change(held.orderId(), OrderStatus.EXPIRED);
        processor.process(held.orderId());
        assertThat(status(held)).isEqualTo(PaymentStatus.EXPIRED);
        provider.change(held.orderId(), OrderStatus.PAID);
        return held;
    }

    private void receive(Held held) {
        notifications.receive(held.orderId(), "payment.updated", "{}");
    }

    private void runJobsHourly(int hours) {
        for (int hour = 0; hour < hours; hour++) {
            clock.advance(Duration.ofHours(1));
            reconciliation.run();
            refunds.run();
        }
    }

    private long unfinished() {
        return jdbc.sql("SELECT count(*) FROM payment_webhook_event WHERE processed_at IS NULL")
                .query(Long.class)
                .single();
    }
}
