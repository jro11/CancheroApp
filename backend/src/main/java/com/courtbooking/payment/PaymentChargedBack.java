package com.courtbooking.payment;

import java.util.UUID;

/**
 * The payer took the money back through their bank. A refund still pending is not sent.
 * See {@link Payments} for how to listen.
 */
public record PaymentChargedBack(UUID paymentId, UUID bookingId) {
}
