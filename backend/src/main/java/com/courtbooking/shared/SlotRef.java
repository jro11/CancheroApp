package com.courtbooking.shared;

import java.time.Instant;
import java.util.UUID;

/** A stretch of time on a court, for example one that clashes. */
public record SlotRef(UUID courtId, Instant startsAt, Instant endsAt) {
}
