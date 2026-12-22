package com.courtbooking.payment.internal;

import java.time.Duration;
import java.util.UUID;

/**
 * @param paymentId external reference of the order and idempotency key of its creation
 * @param expiresIn what is left of the hold
 */
public record CheckoutRequest(ClubId club, UUID paymentId, long amountCents, String currency, String title,
                              String payerEmail, Duration expiresIn, String bookingReference) {

    @Override
    public String toString() {
        return "CheckoutRequest[paymentId=" + paymentId + ", payerEmail=***]";
    }
}
