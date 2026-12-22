package com.courtbooking.booking;

import java.time.LocalDate;
import java.util.UUID;

public record BookingCreated(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate) {
}
