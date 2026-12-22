package com.courtbooking.booking.internal;

import com.courtbooking.club.ClubInfo;
import java.time.Duration;
import java.time.Instant;

/** What the policy of a club says about one of its bookings. */
final class BookingPolicies {

    private BookingPolicies() {
    }

    /**
     * Until this moment, included, cancelling gives the deposit back. An online booking
     * keeps the one it was created with; one made by the club follows its rule of today.
     */
    static Instant refundableUntil(BookingRow booking, ClubInfo club) {
        Instant fixed = booking.refundableUntil();
        return fixed != null ? fixed : deadline(booking.startsAt(), club);
    }

    /** What the rule of the club says today about a booking that starts then. */
    static Instant deadline(Instant startsAt, ClubInfo club) {
        return startsAt.minus(Duration.ofHours(club.policy().cancellationDeadlineHours()));
    }
}
