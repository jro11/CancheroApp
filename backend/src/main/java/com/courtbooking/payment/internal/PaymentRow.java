package com.courtbooking.payment.internal;

import com.courtbooking.api.model.PaymentStatus;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

record PaymentRow(UUID id, UUID bookingId, UUID clubId, @Nullable String providerOrderId, PaymentStatus status,
                  long amountCents, String currency, @Nullable String checkoutUrl, Instant createdAt,
                  @Nullable Instant lastCheckedAt) {

    ClubId club() {
        return new ClubId(clubId);
    }
}
