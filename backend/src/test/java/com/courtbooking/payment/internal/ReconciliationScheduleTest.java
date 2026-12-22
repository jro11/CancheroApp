package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class ReconciliationScheduleTest {

    private static final Instant CREATED = Instant.parse("2027-01-08T15:00:00Z");

    @Test
    void asksAtTwoMinutesThenFiveFifteenAndEverySixtyUntilADayOld() {
        List<Long> checks = new ArrayList<>();
        Instant last = null;
        for (long minute = 0; minute <= 24 * 60; minute++) {
            Instant now = at(minute);
            if (ReconciliationSchedule.isDue(CREATED, last, now)) {
                checks.add(minute);
                last = now;
            }
        }

        assertThat(checks).startsWith(2L, 7L, 22L, 82L, 142L);
        // The last one is at 24 hours, when the payment can be given up.
        assertThat(checks).endsWith(1342L, 1402L, 1440L);
    }

    @ParameterizedTest
    @CsvSource({
            // Checked early by the return page: the job still asks at 2 minutes.
            "1, 1, false",
            "1, 2, true",
            "3, 7, false",
            "3, 8, true",
            "10, 24, false",
            "10, 25, true",
    })
    void countsFromTheLastCheckWhoeverMadeIt(long checkedAt, long now, boolean due) {
        assertThat(ReconciliationSchedule.isDue(CREATED, at(checkedAt), at(now))).isEqualTo(due);
    }

    private static Instant at(long minutes) {
        return CREATED.plus(Duration.ofMinutes(minutes));
    }
}
