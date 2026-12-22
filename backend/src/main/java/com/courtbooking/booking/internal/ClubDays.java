package com.courtbooking.booking.internal;

import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.SlotCatalog;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZonedDateTime;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * The day of a club that a moment belongs to. After midnight it can still be the
 * previous day, and that is the day whose availability shows the slot.
 */
@Component
class ClubDays {

    /** A club closes at 06:00 at the latest (minute 1800). */
    private static final LocalTime LATEST_CLOSING = LocalTime.of(6, 0);

    private final ClubDirectory directory;
    private final SlotCatalog catalog;

    ClubDays(ClubDirectory directory, SlotCatalog catalog) {
        this.directory = directory;
        this.catalog = catalog;
    }

    LocalDate of(UUID clubId, Instant startsAt) {
        ZonedDateTime local = startsAt.atZone(directory.byId(clubId).zone());
        LocalDate date = local.toLocalDate();
        if (!local.toLocalTime().isBefore(LATEST_CLOSING)) {
            return date;
        }
        LocalDate previous = date.minusDays(1);
        boolean stillOpen = catalog.slots(clubId, previous).stream()
                .anyMatch(slot -> !slot.startsAt().isAfter(startsAt) && slot.endsAt().isAfter(startsAt));
        return stillOpen ? previous : date;
    }
}
