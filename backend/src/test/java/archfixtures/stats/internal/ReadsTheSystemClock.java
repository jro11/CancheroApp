package archfixtures.stats.internal;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.Date;
import java.util.function.LongSupplier;
import java.util.function.Supplier;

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

    Supplier<Instant> instantReference() {
        return Instant::now;
    }

    Supplier<Instant> insideALambda() {
        return () -> Instant.now();
    }

    long millis() {
        return System.currentTimeMillis();
    }

    LongSupplier millisReference() {
        return System::currentTimeMillis;
    }

    Date date() {
        return new Date();
    }

    Supplier<Date> dateReference() {
        return Date::new;
    }

    /** Allowed: a date of a given instant reads no clock. */
    Date dateOf(Instant instant) {
        return new Date(instant.toEpochMilli());
    }

    /** Allowed: the clock is given. */
    Instant fine(Clock clock) {
        return Instant.now(clock);
    }
}
