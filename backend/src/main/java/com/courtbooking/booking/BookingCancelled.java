package com.courtbooking.booking;

import java.time.LocalDate;
import java.util.UUID;

public record BookingCancelled(UUID bookingId, UUID clubId, UUID courtId, LocalDate localDate, CancelledBy by,
                               boolean refunded) {
}
