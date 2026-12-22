package com.courtbooking;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.api.BookingsApi;
import com.courtbooking.api.ClubsApi;
import com.courtbooking.api.model.BookingCreated;
import com.courtbooking.api.model.ClubDetail;
import com.courtbooking.api.model.ClubSummary;
import com.courtbooking.api.model.PriceRuleInput;
import com.courtbooking.api.model.Problem;
import com.courtbooking.api.model.Session;
import com.courtbooking.api.model.Sport;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class OpenApiContractTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    void ac_11_02_generatedOpenApiContractCompilesAndSerializesWithJackson3() {
        UUID clubId = UUID.randomUUID();
        ClubSummary club = new ClubSummary(
            clubId,
            "club-demo",
            "Club Demo",
            "Cordoba",
            List.of(Sport.PADEL),
            2_400_000L
        );

        String json = objectMapper.writeValueAsString(club);
        ClubSummary restored = objectMapper.readValue(json, ClubSummary.class);

        assertThat(restored.getId()).isEqualTo(clubId);
        assertThat(restored.getSlug()).isEqualTo("club-demo");
        assertThat(restored.getName()).isEqualTo("Club Demo");
        assertThat(restored.getCity()).isEqualTo("Cordoba");
        assertThat(restored.getSports()).containsExactly(Sport.PADEL);
        assertThat(restored.getFromPriceCents()).isEqualTo(2_400_000L);

        PriceRuleInput rule = new PriceRuleInput(
            "Evening",
            Set.of(1, 2, 3),
            1080,
            1440,
            3_200_000L,
            10
        );
        PriceRuleInput restoredRule = objectMapper.readValue(
            objectMapper.writeValueAsString(rule),
            PriceRuleInput.class
        );
        assertThat(restoredRule.getWeekdays()).containsExactlyInAnyOrder(1, 2, 3);

        BookingCreated bookingCreated = new BookingCreated(
            "K7M2QX9P",
            "manage-token",
            "/dev/checkout/mock-order",
            OffsetDateTime.of(2027, 1, 10, 22, 40, 0, 0, ZoneOffset.UTC)
        );
        assertThat(bookingCreated.getReference()).isEqualTo("K7M2QX9P");
        assertThat(ClubsApi.PATH_LIST_CLUBS).isEqualTo("/clubs");
        assertThat(BookingsApi.PATH_CREATE_BOOKING).isEqualTo("/clubs/{slug}/bookings");
        assertThat(ClubDetail.class).isNotNull();
        assertThat(Session.class).isNotNull();
        assertThat(Problem.class).isNotNull();
    }
}
