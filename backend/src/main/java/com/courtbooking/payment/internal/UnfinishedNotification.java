package com.courtbooking.payment.internal;

import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/**
 * An order with notifications that were not processed to the end.
 *
 * @param receivedAt when the newest of them arrived
 * @param paymentId  null when no payment has that order
 */
record UnfinishedNotification(String providerOrderId, Instant receivedAt, @Nullable UUID paymentId,
        @Nullable Instant lastCheckedAt) {
}
