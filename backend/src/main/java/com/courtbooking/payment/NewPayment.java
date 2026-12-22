package com.courtbooking.payment;

import java.util.UUID;

public record NewPayment(UUID bookingId, UUID clubId, long amountCents, String currency) {
}
