package com.courtbooking.payment.internal;

import java.util.UUID;

/** @param refundId idempotency key; every attempt of one refund sends the same */
public record RefundRequest(ClubId club, String providerOrderId, UUID refundId, long amountCents) {
}
