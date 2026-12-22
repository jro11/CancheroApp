package com.courtbooking.payment;

import java.util.UUID;

/**
 * The expected amount was paid. It may arrive late, for a booking in any state, and
 * after a {@link PaymentRejected} of the same booking. See {@link Payments} for how to
 * listen.
 */
public record PaymentApproved(UUID bookingId) {
}
