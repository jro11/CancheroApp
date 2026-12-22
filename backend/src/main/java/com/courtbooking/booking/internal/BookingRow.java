package com.courtbooking.booking.internal;

import com.courtbooking.api.model.BookingKind;
import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.booking.CancelledBy;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** A row of {@code booking}, as read at one moment. */
record BookingRow(UUID id, String reference, UUID clubId, UUID courtId, @Nullable UUID userId, BookingKind kind,
                  BookingStatus status, Instant startsAt, Instant endsAt, @Nullable String customerName,
                  @Nullable String customerEmail, @Nullable String customerPhone, Locale locale, long priceCents,
                  long depositCents, @Nullable Instant holdExpiresAt, @Nullable Instant refundableUntil,
                  @Nullable CancelledBy cancelledBy, Instant createdAt) {

    /**
     * An online booking keeps the end of its hold until it is confirmed. So this says
     * whether a booking that was later cancelled had already used its payment.
     */
    boolean neverConfirmed() {
        return holdExpiresAt != null;
    }

    boolean holdRanOut(Instant now) {
        return holdExpiresAt != null && !holdExpiresAt.isAfter(now);
    }

    @Override
    public String toString() {
        // Without the customer: rows end up in logs and exception messages.
        return "BookingRow[id=" + id + ", status=" + status + "]";
    }
}
