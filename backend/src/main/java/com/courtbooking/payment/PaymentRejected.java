package com.courtbooking.payment;

import java.util.UUID;

/**
 * The payment failed or expired, or what was paid is not what was asked and goes back.
 * Money may still arrive later, with a {@link PaymentApproved}. See {@link Payments}
 * for how to listen.
 */
public record PaymentRejected(UUID bookingId) {
}
