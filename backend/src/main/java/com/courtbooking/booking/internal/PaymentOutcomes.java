package com.courtbooking.booking.internal;

import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.booking.CancelledBy;
import com.courtbooking.booking.LatePaymentRefunded;
import com.courtbooking.payment.PaymentApproved;
import com.courtbooking.payment.PaymentRejected;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.Payments;
import com.courtbooking.payment.RefundReason;
import com.courtbooking.shared.CourtLock;
import java.time.Clock;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * What a payment does to its booking, in the transaction that changes the payment. Events
 * may arrive twice, late or while the booking changes, so the status is read again under a
 * lock and every handler does nothing when there is nothing left to do.
 *
 * <p>Locks are always taken court first, booking second.
 */
@Component
class PaymentOutcomes {

    private static final Logger log = LoggerFactory.getLogger(PaymentOutcomes.class);

    private final BookingStore store;
    private final BookingLifecycle lifecycle;
    private final CourtLock courtLock;
    private final Payments payments;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    PaymentOutcomes(BookingStore store, BookingLifecycle lifecycle, CourtLock courtLock, Payments payments,
            ApplicationEventPublisher events, Clock clock) {
        this.store = store;
        this.lifecycle = lifecycle;
        this.courtLock = courtLock;
        this.payments = payments;
        this.events = events;
        this.clock = clock;
    }

    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    void on(PaymentApproved event) {
        Optional<BookingRow> seen = store.find(event.bookingId());
        if (seen.isEmpty()) {
            log.warn("Payment approved for booking {}, which does not exist", event.bookingId());
            return;
        }
        BookingRow booking = seen.get();
        // Looked at without a lock first: no other status ever goes back to these two, and a
        // confirmed booking must not be locked while its payment row is, or a cancellation,
        // which locks them in the other order, could deadlock with this.
        if (booking.status() == BookingStatus.PENDING_PAYMENT || booking.status() == BookingStatus.EXPIRED) {
            courtLock.acquire(booking.courtId());
            booking = store.lock(booking.id()).orElseThrow();
        }
        switch (booking.status()) {
            case PENDING_PAYMENT -> lifecycle.confirm(booking);
            case EXPIRED -> paidLate(booking);
            case CANCELLED -> paidAfterCancelling(booking);
            // Confirmed by this same payment already: the event is a repetition.
            case CONFIRMED, COMPLETED, NO_SHOW -> {
            }
        }
    }

    @EventListener
    @Transactional(propagation = Propagation.MANDATORY)
    void on(PaymentRejected event) {
        if (store.find(event.bookingId()).filter(booking -> booking.status() == BookingStatus.PENDING_PAYMENT)
                .isEmpty()) {
            return;
        }
        store.lock(event.bookingId())
                .filter(booking -> booking.status() == BookingStatus.PENDING_PAYMENT)
                .ifPresent(lifecycle::expire);
    }

    /** The money arrived after the hold was gone: the slot if it is still free, the money back if not. */
    private void paidLate(BookingRow booking) {
        // Already answered with a refund. The slot may be free again, but the money is going back.
        if (payments.ofBooking(booking.id()).flatMap(PaymentView::refund).isPresent()) {
            return;
        }
        if (booking.startsAt().isAfter(clock.instant())) {
            lifecycle.expireRunOutHolds(booking.courtId(), booking.startsAt(), booking.endsAt());
            // Checked, not tried: a failed statement would break the transaction and lose the refund.
            if (!store.isOccupied(booking.courtId(), booking.startsAt(), booking.endsAt())) {
                lifecycle.confirm(booking);
                return;
            }
        }
        payments.requestFullRefund(booking.id(), RefundReason.LATE_PAYMENT);
        events.publishEvent(new LatePaymentRefunded(booking.id(), booking.clubId()));
    }

    /** Money for a booking that will never be played goes back. */
    private void paidAfterCancelling(BookingRow booking) {
        // Cancelled after it was confirmed: the cancellation already decided about the deposit.
        if (booking.neverConfirmed()) {
            payments.requestFullRefund(booking.id(), booking.cancelledBy() == CancelledBy.CLUB
                    ? RefundReason.CLUB_CANCELLED : RefundReason.CUSTOMER_CANCELLED);
        }
    }
}
