package com.courtbooking.payment;

import com.courtbooking.api.model.RefundStatus;
import java.time.Instant;
import java.util.Optional;

public record RefundView(RefundStatus status, long amountCents, Optional<Instant> completedAt) {
}
