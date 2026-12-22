package com.courtbooking.booking.internal;

import com.courtbooking.booking.BookingReader;
import com.courtbooking.booking.BookingView;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class UnimplementedBookingReader implements BookingReader {

    @Override
    public BookingView get(UUID bookingId) {
        throw new UnsupportedOperationException("BookingReader.get is not implemented yet");
    }

    @Override
    public String manageLink(UUID bookingId) {
        throw new UnsupportedOperationException("BookingReader.manageLink is not implemented yet");
    }
}
