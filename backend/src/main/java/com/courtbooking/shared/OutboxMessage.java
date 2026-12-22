package com.courtbooking.shared;

import java.time.Instant;
import java.util.Locale;
import java.util.Map;

public record OutboxMessage(String type, String recipient, Locale locale, String dedupeKey,
                            Instant availableAt, Map<String, ?> payload) {
}
