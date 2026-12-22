package com.courtbooking.payment;

import java.time.Duration;

public record CheckoutDetails(String title, String payerEmail, Duration expiresIn, String bookingReference) {
}
