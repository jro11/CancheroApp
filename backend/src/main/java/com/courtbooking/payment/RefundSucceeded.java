package com.courtbooking.payment;

import java.util.UUID;

public record RefundSucceeded(UUID refundId, UUID bookingId) {
}
