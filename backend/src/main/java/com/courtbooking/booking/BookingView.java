package com.courtbooking.booking;

import com.courtbooking.api.model.BookingKind;
import com.courtbooking.api.model.BookingStatus;
import java.time.Instant;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** The customer fields are empty for a block, which has no customer. */
public record BookingView(UUID id, String reference, UUID clubId, UUID courtId, Optional<UUID> userId,
                          BookingKind kind, BookingStatus status, Instant startsAt, Instant endsAt,
                          @Nullable String customerName, @Nullable String customerEmail, @Nullable String customerPhone,
                          Locale locale, long priceCents, long depositCents, Instant refundableUntil,
                          Optional<CancelledBy> cancelledBy) {
}
