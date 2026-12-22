package com.courtbooking.booking.internal;

import java.time.LocalDate;

/** Dates that can be computed with and stored; anything else is nonsense input, not a day. */
final class Dates {

    private Dates() {
    }

    static boolean holds(int year) {
        return year >= 1 && year <= 9999;
    }

    static boolean holds(LocalDate date) {
        return holds(date.getYear());
    }
}
