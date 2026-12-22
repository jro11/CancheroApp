package com.courtbooking.booking;

import java.time.LocalDate;
import java.util.UUID;

public record BookingExpired(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate) {
}
