package com.courtbooking.payment;

import java.util.UUID;

/** The money went back to the payer. See {@link Payments} for how to listen. */
public record RefundSucceeded(UUID refundId, UUID bookingId) {
}
