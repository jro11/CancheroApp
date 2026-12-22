package com.courtbooking.payment;

import java.util.UUID;

/**
 * The provider says that the money is still there and the refund is given up: it has to
 * be paid back by hand. See {@link Payments} for how to listen.
 */
public record RefundFailed(UUID refundId, UUID bookingId) {
}
