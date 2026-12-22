package archfixtures.stats.internal;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

class ReadsTheSystemClock {

    Instant instant() {
        return Instant.now();
    }

    LocalDate today(ZoneId zone) {
        return LocalDate.now(zone);
    }

    Clock ownClock() {
        return Clock.systemUTC();
    }

    /** Allowed: the clock is given. */
    Instant fine(Clock clock) {
        return Instant.now(clock);
    }
}
