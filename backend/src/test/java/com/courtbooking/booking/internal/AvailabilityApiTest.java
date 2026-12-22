package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;

import com.courtbooking.api.model.BookingStatus;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class AvailabilityApiTest extends BookingScenario {

    private static final LocalDate TOMORROW = TODAY.plusDays(1);

    private Answer day(LocalDate date) {
        Answer answer = send(get("/api/v1/clubs/{slug}/availability", SLUG).param("date", date.toString()));
        assertThat(answer.status()).isEqualTo(200);
        return answer;
    }

    private static String statusAt(Answer day, UUID courtId, Instant startsAt) {
        List<String> found = day.read("$.courts[?(@.court.id == '" + courtId + "')].slots[?(@.startsAt == '"
                + startsAt + "')].status");
        assertThat(found).hasSize(1);
        return found.getFirst();
    }

    @Test
    void listsEverySlotOfTheDayWithItsPriceAndDeposit() {
        Answer day = day(TOMORROW);

        assertThat(day.<Boolean>read("$.open")).isTrue();
        assertThat(day.<String>read("$.date")).isEqualTo("2027-01-09");
        assertThat(day.<String>read("$.lastBookableDate")).isEqualTo("2027-01-15");
        assertThat(day.<List<String>>read("$.courts[0].slots[*].startsAt")).hasSize(10)
                .startsWith("2027-01-09T12:00:00Z");
        assertThat(day.<Integer>read("$.courts[0].slots[0].priceCents")).isEqualTo(2_400_000);
        assertThat(day.<Integer>read("$.courts[0].slots[0].depositCents")).isEqualTo(720_000);
        assertThat(day.<List<String>>read("$.courts[0].slots[*].status")).containsOnly("AVAILABLE");
    }

    @Test
    void aRegisteredPlayerSeesTheirOwnWindow() {
        UUID player = data.user("player@example.com");

        Answer day = send(get("/api/v1/clubs/{slug}/availability", SLUG)
                .param("date", TOMORROW.toString()).with(user(player.toString())));

        assertThat(day.<String>read("$.lastBookableDate")).isEqualTo("2027-01-22");
    }

    @Test
    void ac_03_03_aBlockTakesEverySlotItOverlaps() {
        data.booking(club, court).block().between(tomorrowAt("19:00"), tomorrowAt("20:00")).insert();

        Answer day = day(TOMORROW);

        assertThat(statusAt(day, court, tomorrowAt("16:30"))).isEqualTo("AVAILABLE");
        assertThat(statusAt(day, court, tomorrowAt("18:00"))).isEqualTo("TAKEN");
        assertThat(statusAt(day, court, tomorrowAt("19:30"))).isEqualTo("TAKEN");
        assertThat(statusAt(day, court, tomorrowAt("21:00"))).isEqualTo("AVAILABLE");
    }

    @Test
    void saysWhatEverySlotIs() {
        data.booking(club, court).status(BookingStatus.PENDING_PAYMENT)
                .between(tomorrowAt("09:00"), tomorrowAt("10:30")).insert();
        data.booking(club, court).between(tomorrowAt("10:30"), tomorrowAt("12:00")).insert();
        data.booking(club, court).status(BookingStatus.COMPLETED)
                .between(tomorrowAt("12:00"), tomorrowAt("13:30")).insert();
        data.booking(club, court).status(BookingStatus.NO_SHOW)
                .between(tomorrowAt("13:30"), tomorrowAt("15:00")).insert();
        data.booking(club, court).status(BookingStatus.CANCELLED)
                .between(tomorrowAt("15:00"), tomorrowAt("16:30")).insert();
        data.booking(club, court).status(BookingStatus.EXPIRED)
                .between(tomorrowAt("16:30"), tomorrowAt("18:00")).insert();

        Answer day = day(TOMORROW);

        assertThat(day.<List<String>>read("$.courts[0].slots[*].status")).containsExactly(
                "HELD", "TAKEN", "TAKEN", "TAKEN", "AVAILABLE", "AVAILABLE",
                "AVAILABLE", "AVAILABLE", "AVAILABLE", "AVAILABLE");

        clock.advance(Duration.ofMinutes(10));
        // The hold ran out and nobody cleaned it yet.
        assertThat(statusAt(day(TOMORROW), court, tomorrowAt("09:00"))).isEqualTo("AVAILABLE");
    }

    @Test
    void slotsThatStartedArePast() {
        Answer today = day(TODAY);

        assertThat(statusAt(today, court, at(TODAY, "10:30"))).isEqualTo("PAST");
        assertThat(statusAt(today, court, at(TODAY, "12:00"))).isEqualTo("PAST");
        assertThat(statusAt(today, court, at(TODAY, "13:30"))).isEqualTo("AVAILABLE");
    }

    @Test
    void ac_03_13_todayIsTheLocalDateOfTheClub() {
        // 22:30 on the 8th in Córdoba is already the 9th in UTC.
        clock.set(Instant.parse("2027-01-09T01:30:00Z"));

        Answer today = day(TODAY);

        assertThat(today.<String>read("$.lastBookableDate")).isEqualTo("2027-01-15");
        assertThat(statusAt(today, court, at(TODAY, "22:30"))).isEqualTo("PAST");
        assertThat(book(at(TODAY.plusDays(8), "18:00")).code()).isEqualTo("OUTSIDE_BOOKING_WINDOW");
        assertThat(book(at(TODAY.plusDays(7), "18:00")).status()).isEqualTo(201);
    }

    @Test
    void ac_02_07_aDeactivatedCourtDisappearsForPlayersAndKeepsItsBookings() {
        Held booking = confirmed(tomorrowAt("18:00"));

        jdbc.sql("UPDATE court SET active = false WHERE id = :id").param("id", court).update();

        assertThat(day(TOMORROW).<List<Object>>read("$.courts")).isEmpty();
        assertThat(book(tomorrowAt("19:30")).code()).isEqualTo("NOT_FOUND");
        assertThat(status(booking.id())).isEqualTo("CONFIRMED");
        assertThat(view(booking).<String>read("$.court.name")).isEqualTo("Cancha 1");
    }

    @Test
    void aDayWithoutOpeningHoursIsClosed() {
        jdbc.sql("DELETE FROM opening_hours WHERE weekday = 6").update();

        Answer day = day(TOMORROW);

        assertThat(day.<Boolean>read("$.open")).isFalse();
        assertThat(day.<List<Object>>read("$.courts[0].slots")).isEmpty();
    }

    @Test
    void aDateOutsideAnyCalendarIsRejected() {
        for (String date : List.of("+999999-01-01", "-999999999-01-01", "+999999999-12-31")) {
            Answer answer = send(get("/api/v1/clubs/{slug}/availability", SLUG).param("date", date));
            assertThat(answer.status()).isEqualTo(400);
            assertThat(answer.code()).isEqualTo("VALIDATION_FAILED");
        }
    }

    @Test
    void anUnknownClubIsNotFound() {
        Answer answer = send(get("/api/v1/clubs/{slug}/availability", "nope").param("date", TODAY.toString()));

        assertThat(answer.status()).isEqualTo(404);
    }
}
