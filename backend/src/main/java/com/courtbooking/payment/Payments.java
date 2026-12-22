package com.courtbooking.payment;

import java.util.Optional;
import java.util.UUID;

/** What the booking module uses to charge and to refund. */
public interface Payments {

    /** Inside the transaction of the caller. The payment starts as {@code CREATED}. */
    UUID open(NewPayment payment);

    /** Outside any transaction, or {@code PAYMENT_PROVIDER_UNAVAILABLE}. */
    Checkout checkout(UUID paymentId, CheckoutDetails details);

    Optional<PaymentView> ofBooking(UUID bookingId);

    /** Inside the transaction of the caller. Does nothing if nothing was paid. */
    void requestFullRefund(UUID bookingId, RefundReason reason);

    /** Asks the provider, at most once every 5 seconds. */
    void checkIfStale(UUID bookingId);
}
