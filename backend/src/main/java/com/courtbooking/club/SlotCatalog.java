package com.courtbooking.club;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.OptionalLong;
import java.util.UUID;

public interface SlotCatalog {

    boolean isOpen(UUID clubId, LocalDate date);

    /** Slots of the active courts. Slots without a price are left out. */
    List<PricedSlot> slots(UUID clubId, LocalDate date);

    /** The sum of the slots covered. */
    OptionalLong price(UUID courtId, Instant startsAt, Instant endsAt);

    long openMinutes(UUID clubId, LocalDate date);
}
