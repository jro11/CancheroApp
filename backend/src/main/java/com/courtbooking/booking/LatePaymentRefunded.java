package com.courtbooking.booking;

import java.util.UUID;

public record LatePaymentRefunded(UUID bookingId, UUID clubId) {
}
