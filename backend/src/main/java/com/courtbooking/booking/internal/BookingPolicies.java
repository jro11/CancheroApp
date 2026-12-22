package com.courtbooking.booking.internal;

import com.courtbooking.club.ClubInfo;
import java.time.Duration;
import java.time.Instant;

/** What the policy of a club says about one of its bookings. */
final class BookingPolicies {

    private BookingPolicies() {
    }

    /** Until this moment, included, cancelling gives the deposit back. */
    static Instant refundableUntil(BookingRow booking, ClubInfo club) {
        return booking.startsAt().minus(Duration.ofHours(club.policy().cancellationDeadlineHours()));
    }
}
