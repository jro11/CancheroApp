package com.courtbooking.club.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.club.PricedSlot;
import com.courtbooking.club.SlotCatalog;
import com.courtbooking.shared.ApiException;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.OptionalLong;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaSlotCatalog implements SlotCatalog {

    private static final int MINUTES_PER_DAY = 1440;

    private final ClubRepository clubs;
    private final CourtRepository courts;
    private final OpeningHoursRepository openingHours;
    private final PriceRuleRepository priceRules;

    JpaSlotCatalog(ClubRepository clubs, CourtRepository courts,
            OpeningHoursRepository openingHours, PriceRuleRepository priceRules) {
        this.clubs = clubs;
        this.courts = courts;
        this.openingHours = openingHours;
        this.priceRules = priceRules;
    }

    @Override
    public boolean isOpen(UUID clubId, LocalDate date) {
        return openingHours.findByIdClubIdAndIdWeekday(clubId, date.getDayOfWeek().getValue()).isPresent();
    }

    @Override
    public List<PricedSlot> slots(UUID clubId, LocalDate date) {
        ClubEntity club = clubs.findById(clubId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        OpeningHoursEntity hours = openingHours
                .findByIdClubIdAndIdWeekday(clubId, date.getDayOfWeek().getValue())
                .orElse(null);
        if (hours == null) {
            return List.of();
        }
        List<CourtEntity> activeCourts = courts.findByClubIdAndActiveTrueOrderByDisplayOrderAscNameAsc(clubId);
        if (activeCourts.isEmpty()) {
            return List.of();
        }
        List<Pricing.Rule> rules = rulesOf(clubId);
        ZoneId zone = club.getTimezone();
        List<PricedSlot> result = new ArrayList<>();
        for (CourtEntity court : activeCourts) {
            result.addAll(Pricing.slotsForCourt(
                    court.getId(), court.getSlotMinutes(), date, zone,
                    hours.getOpensMinute(), hours.getClosesMinute(), rules));
        }
        return List.copyOf(result);
    }

    @Override
    public OptionalLong price(UUID courtId, Instant startsAt, Instant endsAt) {
        if (startsAt == null || endsAt == null || !endsAt.isAfter(startsAt)) {
            return OptionalLong.empty();
        }
        CourtEntity court = courts.findById(courtId).orElse(null);
        if (court == null || !court.isActive()) {
            return OptionalLong.empty();
        }
        ClubEntity club = clubs.findById(court.getClubId()).orElse(null);
        if (club == null) {
            return OptionalLong.empty();
        }
        ZoneId zone = club.getTimezone();
        LocalDate localDate = startsAt.atZone(zone).toLocalDate();
        List<Pricing.Rule> rules = rulesOf(club.getId());

        // Past-midnight slots belong to the previous club day (AC-02-08).
        LocalDate previousDay = localDate.minusDays(1);
        OpeningHoursEntity previousHours = openingHours
                .findByIdClubIdAndIdWeekday(club.getId(), previousDay.getDayOfWeek().getValue())
                .orElse(null);
        if (previousHours != null && previousHours.getClosesMinute() > MINUTES_PER_DAY) {
            List<PricedSlot> previousSlots = Pricing.slotsForCourt(
                    court.getId(), court.getSlotMinutes(), previousDay, zone,
                    previousHours.getOpensMinute(), previousHours.getClosesMinute(), rules);
            OptionalLong fromPreviousDay = Pricing.priceForRange(previousSlots, startsAt, endsAt);
            if (fromPreviousDay.isPresent()) {
                return fromPreviousDay;
            }
        }

        OpeningHoursEntity dayHours = openingHours
                .findByIdClubIdAndIdWeekday(club.getId(), localDate.getDayOfWeek().getValue())
                .orElse(null);
        if (dayHours == null) {
            return OptionalLong.empty();
        }
        List<PricedSlot> daySlots = Pricing.slotsForCourt(
                court.getId(), court.getSlotMinutes(), localDate, zone,
                dayHours.getOpensMinute(), dayHours.getClosesMinute(), rules);
        return Pricing.priceForRange(daySlots, startsAt, endsAt);
    }

    @Override
    public long deposit(long priceCents, int depositPercent) {
        return Pricing.deposit(priceCents, depositPercent);
    }

    @Override
    public long openMinutes(UUID clubId, LocalDate date) {
        OpeningHoursEntity hours = openingHours
                .findByIdClubIdAndIdWeekday(clubId, date.getDayOfWeek().getValue())
                .orElse(null);
        if (hours == null) {
            return 0L;
        }
        long activeCourts = courts.countByClubIdAndActiveTrue(clubId);
        return (long) (hours.getClosesMinute() - hours.getOpensMinute()) * activeCourts;
    }

    private List<Pricing.Rule> rulesOf(UUID clubId) {
        return priceRules.findByClubIdOrderByPriorityDescIdAsc(clubId).stream()
                .map(Pricing.Rule::fromEntity)
                .toList();
    }
}
