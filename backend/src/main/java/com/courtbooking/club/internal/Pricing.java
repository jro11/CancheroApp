package com.courtbooking.club.internal;

import com.courtbooking.club.PricedSlot;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.OptionalLong;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;

/** Pure pricing, deposit and slot-generation rules (spec 02). */
final class Pricing {

    record Rule(String id, @Nullable String courtId, Set<Integer> weekdays,
                int startsMinute, int endsMinute, long priceCents, int priority) {

        static Rule fromEntity(PriceRuleEntity entity) {
            Set<Integer> days = Arrays.stream(entity.getWeekdays())
                    .map(Short::intValue)
                    .collect(Collectors.toUnmodifiableSet());
            return new Rule(
                    entity.getId().toString(),
                    entity.getCourtId() == null ? null : entity.getCourtId().toString(),
                    days,
                    entity.getStartsMinute(),
                    entity.getEndsMinute(),
                    entity.getPriceCents(),
                    entity.getPriority());
        }
    }

    private static final Comparator<Rule> RULE_ORDER = Comparator
            .comparingInt(Rule::priority).reversed()
            .thenComparing(rule -> rule.courtId() == null)
            .thenComparingInt(rule -> rule.endsMinute() - rule.startsMinute())
            .thenComparing(Rule::id);

    private Pricing() {
    }

    static OptionalLong priceForSlot(List<Rule> rules, String courtId, int weekday, int startMinute) {
        return rules.stream()
                .filter(rule -> rule.courtId() == null || rule.courtId().equals(courtId))
                .filter(rule -> rule.weekdays().contains(weekday))
                .filter(rule -> startMinute >= rule.startsMinute() && startMinute < rule.endsMinute())
                .min(RULE_ORDER)
                .map(rule -> OptionalLong.of(rule.priceCents()))
                .orElseGet(OptionalLong::empty);
    }

    /**
     * Deposit = {@code price * depositPercent / 100}, rounded up to a whole peso (100 cents),
     * and never above the price.
     */
    static long deposit(long priceCents, int depositPercent) {
        if (priceCents <= 0 || depositPercent <= 0) {
            return 0;
        }
        long scaled = Math.multiplyExact(priceCents, (long) depositPercent);
        long wholePesos = (scaled + 9_999L) / 10_000L;
        return Math.min(priceCents, Math.multiplyExact(wholePesos, 100L));
    }

    static List<PricedSlot> slotsForCourt(UUID courtId, int slotMinutes, LocalDate date, ZoneId zone,
            int opensMinute, int closesMinute, List<Rule> rules) {
        int weekday = date.getDayOfWeek().getValue();
        String courtKey = courtId.toString();
        List<PricedSlot> result = new ArrayList<>();
        for (int minute = opensMinute; minute + slotMinutes <= closesMinute; minute += slotMinutes) {
            OptionalLong price = priceForSlot(rules, courtKey, weekday, minute);
            if (price.isPresent()) {
                Instant startsAt = date.atStartOfDay().plusMinutes(minute).atZone(zone).toInstant();
                Instant endsAt = date.atStartOfDay().plusMinutes((long) minute + slotMinutes).atZone(zone).toInstant();
                result.add(new PricedSlot(courtId, startsAt, endsAt, price.getAsLong()));
            }
        }
        return List.copyOf(result);
    }

    /** Sum of contiguous priced slots that cover {@code [startsAt, endsAt)} exactly. */
    static OptionalLong priceForRange(List<PricedSlot> daySlots, Instant startsAt, Instant endsAt) {
        if (!endsAt.isAfter(startsAt)) {
            return OptionalLong.empty();
        }
        Instant cursor = startsAt;
        long total = 0;
        for (PricedSlot slot : daySlots) {
            if (slot.startsAt().equals(cursor)) {
                total = Math.addExact(total, slot.priceCents());
                cursor = slot.endsAt();
                if (cursor.equals(endsAt)) {
                    return OptionalLong.of(total);
                }
            }
        }
        return OptionalLong.empty();
    }
}
