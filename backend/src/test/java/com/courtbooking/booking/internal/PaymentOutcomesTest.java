package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.booking.BookingConfirmed;
import com.courtbooking.booking.BookingExpired;
import com.courtbooking.booking.LatePaymentRefunded;
import com.courtbooking.payment.PaymentApproved;
import com.courtbooking.payment.RefundReason;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.IllegalTransactionStateException;

class PaymentOutcomesTest extends BookingScenario {

    private static final Instant SIX_PM = tomorrowAt("18:00");

    @Autowired
    private BookingMaintenance maintenance;

    @Test
    void anApprovedPaymentConfirmsTheBookingOnce() {
        Held held = hold(SIX_PM);

        approve(held.id());
        approve(held.id());

        assertThat(status(held.id())).isEqualTo("CONFIRMED");
        assertThat(events.of(BookingConfirmed.class)).singleElement()
                .extracting(BookingConfirmed::localDate).isEqualTo(TODAY.plusDays(1));
        assertThat(payments.refunds).isEmpty();
    }

    @Test
    void aRejectedPaymentFreesTheSlot() {
        Held held = hold(SIX_PM);

        reject(held.id());
        reject(held.id());

        assertThat(status(held.id())).isEqualTo("EXPIRED");
        assertThat(events.of(BookingExpired.class)).hasSize(1);
        assertThat(book(SIX_PM).status()).isEqualTo(201);
    }

    @Test
    void aRejectionThatArrivesAfterTheApprovalChangesNothing() {
        Held held = confirmed(SIX_PM);

        reject(held.id());

        assertThat(status(held.id())).isEqualTo("CONFIRMED");
    }

    @Test
    void anEventOfAnUnknownBookingIsIgnored() {
        inTransaction(() -> publisher.publishEvent(new PaymentApproved(UUID.randomUUID())));
        reject(UUID.randomUUID());

        assertThat(events.all).isEmpty();
    }

    @Test
    void theBookingOnlyChangesInTheTransactionOfThePayment() {
        Held held = hold(SIX_PM);

        assertThatThrownBy(() -> publisher.publishEvent(new PaymentApproved(held.id())))
                .isInstanceOf(IllegalTransactionStateException.class);
        assertThatThrownBy(() -> inTransaction(() -> {
            payments.markPaid(held.id());
            publisher.publishEvent(new PaymentApproved(held.id()));
            throw new IllegalStateException("the process dies before the commit");
        })).hasMessage("the process dies before the commit");

        assertThat(status(held.id())).isEqualTo("PENDING_PAYMENT");
    }

    @Test
    void ac_03_05_aLatePaymentForAFreeSlotConfirmsTheBooking() {
        Held late = hold(SIX_PM);
        clock.advance(Duration.ofMinutes(11));
        maintenance.expireRunOutHolds();

        approve(late.id());

        assertThat(status(late.id())).isEqualTo("CONFIRMED");
        assertThat(events.of(BookingConfirmed.class)).hasSize(1);
        assertThat(payments.refunds).isEmpty();
    }

    @Test
    void ac_03_05_aHoldThatRanOutDoesNotStopALatePayment() {
        Held late = hold(SIX_PM);
        reject(late.id());
        Held other = hold(SIX_PM);
        clock.advance(Duration.ofMinutes(10));

        approve(late.id());

        assertThat(status(late.id())).isEqualTo("CONFIRMED");
        assertThat(status(other.id())).isEqualTo("EXPIRED");
    }

    @Test
    void ac_03_06_aLatePaymentForATakenSlotIsRefundedInFull() {
        Held late = hold(SIX_PM);
        clock.advance(Duration.ofMinutes(11));
        Held second = confirmed(SIX_PM);

        approve(late.id());

        assertThat(status(late.id())).isEqualTo("EXPIRED");
        assertThat(status(second.id())).isEqualTo("CONFIRMED");
        assertThat(payments.refunds)
                .containsExactly(new FakePayments.Refund(late.id(), RefundReason.LATE_PAYMENT));
        assertThat(events.of(LatePaymentRefunded.class))
                .containsExactly(new LatePaymentRefunded(late.id(), club));
    }

    @Test
    void ac_03_06_aSlotHeldBySomeoneElseIsTakenToo() {
        Held late = hold(SIX_PM);
        clock.advance(Duration.ofMinutes(11));
        Held second = hold(SIX_PM);

        approve(late.id());

        assertThat(status(late.id())).isEqualTo("EXPIRED");
        assertThat(status(second.id())).isEqualTo("PENDING_PAYMENT");
        assertThat(payments.refunds).hasSize(1);
    }

    @Test
    void aLatePaymentForASlotThatStartedIsRefunded() {
        Held late = hold(SIX_PM);
        clock.set(SIX_PM);
        maintenance.expireRunOutHolds();

        approve(late.id());

        assertThat(status(late.id())).isEqualTo("EXPIRED");
        assertThat(payments.refunds).hasSize(1);
    }

    /** The money is already going back: a repeated event must not give the slot as well. */
    @Test
    void aRepeatedLatePaymentNeverConfirmsARefundedBooking() {
        Held late = hold(SIX_PM);
        clock.advance(Duration.ofMinutes(11));
        Held second = hold(SIX_PM);
        approve(late.id());

        reject(second.id());
        approve(late.id());

        assertThat(status(late.id())).isEqualTo("EXPIRED");
        assertThat(occupying()).isZero();
        assertThat(payments.refunds).hasSize(1);
        assertThat(events.of(LatePaymentRefunded.class)).hasSize(1);
    }

    @Test
    void anApprovalThatArrivesAgainAfterACancellationChangesNothing() {
        Held held = confirmed(at(TODAY.plusDays(3), "18:00"));
        cancel(held);

        approve(held.id());

        assertThat(status(held.id())).isEqualTo("CANCELLED");
        assertThat(payments.refunds).hasSize(1);
    }
}
