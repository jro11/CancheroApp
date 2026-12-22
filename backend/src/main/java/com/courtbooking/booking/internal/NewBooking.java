package com.courtbooking.booking.internal;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** An online booking that is about to hold a slot. */
record NewBooking(UUID id, String reference, UUID clubId, UUID courtId, @Nullable UUID userId, Instant startsAt,
                  Instant endsAt, Customer customer, long priceCents, long depositCents, Instant createdAt,
                  Instant holdExpiresAt, Instant refundableUntil, UUID idempotencyKey) {

    record Customer(String name, String email, String phone, String locale) {

        @Override
        public String toString() {
            return "Customer[***]";
        }
    }
}
