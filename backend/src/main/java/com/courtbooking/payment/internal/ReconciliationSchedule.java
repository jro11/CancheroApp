package com.courtbooking.payment.internal;

import java.time.Duration;
import java.time.Instant;
import org.jspecify.annotations.Nullable;

/**
 * When an open payment is asked about: from 2 minutes of age, then 5 minutes later,
 * 15 later and every 60, and once more when it turns 24 hours (spec 04). It depends
 * only on two stored instants, so it survives a restart.
 */
final class ReconciliationSchedule {

    static final Duration FIRST_CHECK = Duration.ofMinutes(2);
    static final Duration LIFETIME = Duration.ofHours(24);

    private static final Duration SECOND_CHECK = FIRST_CHECK.plusMinutes(5);
    private static final Duration THIRD_CHECK = SECOND_CHECK.plusMinutes(15);

    private ReconciliationSchedule() {
    }

    static boolean isDue(Instant createdAt, @Nullable Instant lastCheckedAt, Instant now) {
        Duration age = Duration.between(createdAt, now);
        if (age.compareTo(FIRST_CHECK) < 0) {
            return false;
        }
        if (lastCheckedAt == null) {
            return true;
        }
        Duration ageThen = Duration.between(createdAt, lastCheckedAt);
        if (ageThen.compareTo(FIRST_CHECK) < 0
                || age.compareTo(LIFETIME) >= 0 && ageThen.compareTo(LIFETIME) < 0) {
            return true;
        }
        Duration gap = Duration.ofMinutes(ageThen.compareTo(SECOND_CHECK) < 0 ? 5
                : ageThen.compareTo(THIRD_CHECK) < 0 ? 15 : 60);
        return Duration.between(lastCheckedAt, now).compareTo(gap) >= 0;
    }
}
