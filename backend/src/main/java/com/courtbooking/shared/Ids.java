package com.courtbooking.shared;

import java.security.SecureRandom;
import java.util.UUID;

/** Ids are UUIDs version 7 (RFC 9562): they sort by creation time, to the millisecond. */
public final class Ids {

    private static final SecureRandom RANDOM = new SecureRandom();

    private Ids() {
    }

    public static UUID next() {
        // The wall clock, not the injected Clock: an id must stay unique and ordered
        // even when a test moves the business time around.
        long millis = System.currentTimeMillis();
        long mostSignificant = (millis << 16) | 0x7000L | (RANDOM.nextInt() & 0x0FFF);
        long leastSignificant = 0x8000_0000_0000_0000L | (RANDOM.nextLong() & 0x3FFF_FFFF_FFFF_FFFFL);
        return new UUID(mostSignificant, leastSignificant);
    }
}
