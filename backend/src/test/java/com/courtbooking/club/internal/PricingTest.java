package com.courtbooking.club.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.club.PricedSlot;
import java.nio.file.Path;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;
import java.util.OptionalLong;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import org.jspecify.annotations.Nullable;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;
import tools.jackson.databind.ObjectMapper;

class PricingTest {

    private static final Path CONTRACT = Path.of("..", "docs", "contracts", "pricing-cases.json");
    private static final PricingCases FIXTURE = loadFixture();
    private static final ZoneId CORDOBA = ZoneId.of("America/Argentina/Cordoba");

    record PricingCases(List<RuleFixture> rules, List<PriceCase> cases, List<DepositCase> deposits) {
    }

    record RuleFixture(String id, @Nullable String courtId, Set<Integer> weekdays,
                       int startsMinute, int endsMinute, long priceCents, int priority) {

        Pricing.Rule toRule() {
            return new Pricing.Rule(id, courtId, weekdays, startsMinute, endsMinute, priceCents, priority);
        }
    }

    record PriceCase(String name, String courtId, int weekday, int startMinute, @Nullable Long expectedPriceCents) {
    }

    record DepositCase(long priceCents, int percent, long expectedDepositCents) {
    }

    private static PricingCases loadFixture() {
        return new ObjectMapper().readValue(CONTRACT.toFile(), PricingCases.class);
    }

    static Stream<Arguments> contractPriceCases() {
        return FIXTURE.cases().stream().map(c -> Arguments.of(c.name(), c));
    }

    static Stream<Arguments> contractDepositCases() {
        return FIXTURE.deposits().stream().map(d -> Arguments.of(d.priceCents(), d.percent(), d.expectedDepositCents()));
    }

    @ParameterizedTest(name = "{0}")
    @MethodSource("contractPriceCases")
    void matchesSharedPricingContract(String name, PriceCase testCase) {
        List<Pricing.Rule> rules = FIXTURE.rules().stream().map(RuleFixture::toRule).toList();

        OptionalLong actual = Pricing.priceForSlot(rules, testCase.courtId(), testCase.weekday(), testCase.startMinute());

        if (testCase.expectedPriceCents() == null) {
            assertThat(actual).isEmpty();
        } else {
            assertThat(actual).hasValue(testCase.expectedPriceCents());
        }
    }

    @ParameterizedTest(name = "price={0}, percent={1}% -> deposit={2}")
    @MethodSource("contractDepositCases")
    void matchesSharedDepositContract(long priceCents, int percent, long expectedDepositCents) {
        assertThat(Pricing.deposit(priceCents, percent)).isEqualTo(expectedDepositCents);
    }

    @Test
    void ac_02_01_higherPriorityRuleWinsOnFridayEvening() {
        List<Pricing.Rule> rules = List.of(
                new Pricing.Rule("00000000-0000-0000-0000-000000000001", null, Set.of(1, 2, 3, 4, 5, 6, 7),
                        540, 1800, 2_400_000, 0),
                new Pricing.Rule("00000000-0000-0000-0000-000000000002", null, Set.of(5),
                        1080, 1800, 3_600_000, 10));

        assertThat(Pricing.priceForSlot(rules, "court-a", 5, 1170)).hasValue(3_600_000);
    }

    @Test
    void ac_02_02_courtRuleWinsOverGeneralRuleWithSamePriority() {
        List<Pricing.Rule> rules = List.of(
                new Pricing.Rule("00000000-0000-0000-0000-000000000001", null, Set.of(6),
                        540, 1800, 2_400_000, 5),
                new Pricing.Rule("00000000-0000-0000-0000-000000000002", "court-a", Set.of(6),
                        540, 1800, 2_800_000, 5));

        assertThat(Pricing.priceForSlot(rules, "court-a", 6, 1170)).hasValue(2_800_000);
        assertThat(Pricing.priceForSlot(rules, "court-b", 6, 1170)).hasValue(2_400_000);
    }

    @Test
    void ac_02_03_depositRoundsUpToWholePesoAndNeverExceedsPrice() {
        assertThat(Pricing.deposit(3_205_000, 30)).isEqualTo(961_500);
        assertThat(Pricing.deposit(3_205_100, 30)).isEqualTo(961_600);
        assertThat(Pricing.deposit(50, 30)).isEqualTo(50);
        assertThat(Pricing.deposit(0, 30)).isEqualTo(0);
    }

    @Test
    void ac_02_08_afterMidnightSlotBelongsToPreviousDayAndUsesItsPrice() {
        UUID courtId = UUID.fromString("00000000-0000-0000-0000-0000000000c1");
        LocalDate friday = LocalDate.of(2027, 1, 8); // ISO weekday 5
        List<Pricing.Rule> rules = List.of(
                new Pricing.Rule("00000000-0000-0000-0000-000000000001", null, Set.of(5),
                        1350, 1530, 3_600_000, 10),
                new Pricing.Rule("00000000-0000-0000-0000-000000000002", null, Set.of(6),
                        0, 1800, 2_000_000, 10));

        List<PricedSlot> fridaySlots = Pricing.slotsForCourt(courtId, 90, friday, CORDOBA, 1350, 1530, rules);

        // 22:30-00:00 and 00:00-01:30 in Cordoba (-03:00) = 01:30Z-03:00Z and 03:00Z-04:30Z on Jan 9.
        assertThat(fridaySlots).containsExactly(
                new PricedSlot(courtId, Instant.parse("2027-01-09T01:30:00Z"),
                        Instant.parse("2027-01-09T03:00:00Z"), 3_600_000),
                new PricedSlot(courtId, Instant.parse("2027-01-09T03:00:00Z"),
                        Instant.parse("2027-01-09T04:30:00Z"), 3_600_000));
    }

    @Test
    void lowestIdBreaksTiesDeterministically() {
        List<Pricing.Rule> rules = List.of(
                new Pricing.Rule("00000000-0000-0000-0000-00000000000b", null, Set.of(1), 540, 1440, 2_900_000, 0),
                new Pricing.Rule("00000000-0000-0000-0000-00000000000a", null, Set.of(1), 540, 1440, 2_500_000, 0));

        assertThat(Pricing.priceForSlot(rules, "court-a", 1, 600)).hasValue(2_500_000);
    }

    @Test
    void priceForRangeSumsSlotsCompletelyInsideAndIgnoresUnpricedGaps() {
        UUID courtId = UUID.randomUUID();
        Instant t1 = Instant.parse("2027-01-10T12:00:00Z");
        Instant t2 = Instant.parse("2027-01-10T13:30:00Z");
        Instant t3 = Instant.parse("2027-01-10T15:00:00Z");
        Instant t4 = Instant.parse("2027-01-10T16:30:00Z");
        Instant t5 = Instant.parse("2027-01-10T18:00:00Z");
        List<PricedSlot> slots = List.of(
                new PricedSlot(courtId, t1, t2, 2_400_000),
                new PricedSlot(courtId, t2, t3, 3_200_000),
                // Gap between t3 and t4 (unpriced slot omitted)
                new PricedSlot(courtId, t4, t5, 3_200_000));

        assertThat(Pricing.priceForRange(slots, t1, t2)).hasValue(2_400_000);
        assertThat(Pricing.priceForRange(slots, t1, t3)).hasValue(5_600_000);
        // Unpriced gap between t3 and t4 adds nothing; covered priced slots still sum.
        assertThat(Pricing.priceForRange(slots, t2, t5)).hasValue(6_400_000);
        // Partial overlap with no slot completely inside -> empty.
        assertThat(Pricing.priceForRange(slots, t1.plusSeconds(60), t2)).isEmpty();
        assertThat(Pricing.priceForRange(slots, t2, t1)).isEmpty();
    }
}
