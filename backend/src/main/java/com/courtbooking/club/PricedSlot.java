package com.courtbooking.club;

import java.time.Instant;
import java.util.UUID;

public record PricedSlot(UUID courtId, Instant startsAt, Instant endsAt, long priceCents) {
}
