package com.courtbooking.booking.internal;

import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.SlotStatus;
import com.courtbooking.booking.PlayerTerms;
import com.courtbooking.booking.internal.terms.PlayerTermsCalculator;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.club.PricedSlot;
import com.courtbooking.club.SlotCatalog;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.SignedInUser;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Every slot of one day of a club, and whether it can be taken. */
@Service
class Availability {

    record Day(LocalDate date, boolean open, LocalDate lastBookableDate, List<CourtDay> courts) {
    }

    record CourtDay(CourtInfo court, List<DaySlot> slots) {
    }

    record DaySlot(Instant startsAt, Instant endsAt, SlotStatus status, long priceCents, long depositCents) {
    }

    private final ClubDirectory directory;
    private final SlotCatalog catalog;
    private final BookingStore store;
    private final PlayerTermsCalculator terms;
    private final SignedInUser signedInUser;
    private final Clock clock;

    Availability(ClubDirectory directory, SlotCatalog catalog, BookingStore store, PlayerTermsCalculator terms,
            SignedInUser signedInUser, Clock clock) {
        this.directory = directory;
        this.catalog = catalog;
        this.store = store;
        this.terms = terms;
        this.signedInUser = signedInUser;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    Day of(String slug, LocalDate date) {
        if (!Dates.holds(date)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        ClubInfo club = directory.bySlug(slug);
        PlayerTerms player = terms.of(club.policy(), signedInUser.id());
        LocalDate today = LocalDate.now(clock.withZone(club.zone()));
        List<CourtInfo> courts = directory.courts(club.id(), false);
        List<PricedSlot> slots = catalog.slots(club.id(), date);
        Map<UUID, List<BookingStore.Occupancy>> occupancies = occupancies(courts, slots);
        Instant now = clock.instant();

        List<CourtDay> days = courts.stream()
                .map(court -> new CourtDay(court, slots.stream()
                        .filter(slot -> slot.courtId().equals(court.id()))
                        .sorted(Comparator.comparing(PricedSlot::startsAt))
                        .map(slot -> new DaySlot(slot.startsAt(), slot.endsAt(),
                                status(slot, occupancies.getOrDefault(court.id(), List.of()), now),
                                slot.priceCents(),
                                catalog.deposit(slot.priceCents(), player.depositPercent())))
                        .toList()))
                .toList();
        return new Day(date, catalog.isOpen(club.id(), date), today.plusDays(player.windowDays()), days);
    }

    /** One query for the whole day, whatever the number of courts. */
    private Map<UUID, List<BookingStore.Occupancy>> occupancies(List<CourtInfo> courts, List<PricedSlot> slots) {
        if (courts.isEmpty() || slots.isEmpty()) {
            return Map.of();
        }
        Instant from = slots.stream().map(PricedSlot::startsAt).min(Comparator.naturalOrder()).orElseThrow();
        Instant to = slots.stream().map(PricedSlot::endsAt).max(Comparator.naturalOrder()).orElseThrow();
        return store.occupancies(courts.stream().map(CourtInfo::id).toList(), from, to).stream()
                .collect(Collectors.groupingBy(BookingStore.Occupancy::courtId));
    }

    private static SlotStatus status(PricedSlot slot, List<BookingStore.Occupancy> occupancies, Instant now) {
        if (!slot.startsAt().isAfter(now)) {
            return SlotStatus.PAST;
        }
        SlotStatus status = SlotStatus.AVAILABLE;
        for (BookingStore.Occupancy occupancy : occupancies) {
            if (!occupancy.startsAt().isBefore(slot.endsAt()) || !occupancy.endsAt().isAfter(slot.startsAt())) {
                continue;
            }
            if (occupancy.status() != BookingStatus.PENDING_PAYMENT) {
                return SlotStatus.TAKEN;
            }
            // A hold that ran out counts as free, even before the job cleans it.
            if (occupancy.holdExpiresAt() != null && occupancy.holdExpiresAt().isAfter(now)) {
                status = SlotStatus.HELD;
            }
        }
        return status;
    }
}
