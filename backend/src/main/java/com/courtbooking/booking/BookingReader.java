package com.courtbooking.booking;

import java.util.UUID;

public interface BookingReader {

    BookingView get(UUID bookingId);

    String manageLink(UUID bookingId);
}
