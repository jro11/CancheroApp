package com.courtbooking.payment;

import java.util.UUID;

public record PaymentRejected(UUID bookingId) {
}
