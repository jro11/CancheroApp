package com.courtbooking.payment;

import java.util.UUID;

public record PaymentChargedBack(UUID paymentId, UUID bookingId) {
}
