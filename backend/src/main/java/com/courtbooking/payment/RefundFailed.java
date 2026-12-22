package com.courtbooking.payment;

import java.util.UUID;

public record RefundFailed(UUID refundId, UUID bookingId) {
}
