package com.courtbooking.club.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.Sport;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.identity.ClubLabel;
import com.courtbooking.identity.ClubLabels;
import com.courtbooking.shared.ApiException;
import com.courtbooking.testing.IntegrationTest;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

class ClubsApiTest extends IntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ClubDirectory directory;

    @Autowired
    private ClubLabels labels;

    @Test
    void listsActiveClubsByNameWithoutDemos() throws Exception {
        data.club().slug("norte").name("Club Norte").insert();
        data.club().slug("centro").name("Club Centro").insert();
        data.club().slug("closed").inactive().insert();
        data.club().slug("demo-1").demoUntil(Instant.parse("2027-02-01T00:00:00Z")).insert();

        mvc.perform(get("/api/v1/clubs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].slug").value(contains("centro", "norte")));
    }

    @Test
    void anEmptyListIsAnEmptyArray() throws Exception {
        mvc.perform(get("/api/v1/clubs")).andExpect(status().isOk()).andExpect(content().json("[]", JsonCompareMode.STRICT));
    }

    @Test
    void summarisesTheSportsAndTheLowestPriceOfTheActiveCourts() throws Exception {
        UUID club = data.club().slug("club-demo").name("Club Demo").insert();
        UUID padel = data.court(club).sport(Sport.PADEL).insert();
        data.court(club).sport(Sport.PADEL).insert();
        data.court(club).sport(Sport.FOOTBALL_5).insert();
        UUID retired = data.court(club).sport(Sport.TENNIS).inactive().insert();
        data.priceRule(club).price(3_200_000).insert();
        data.priceRule(club).court(padel).price(2_400_000).insert();
        data.priceRule(club).court(retired).price(100_000).insert();

        mvc.perform(get("/api/v1/clubs"))
                .andExpect(content().json("""
                        [{"id": "%s", "slug": "club-demo", "name": "Club Demo", "city": "Córdoba",
                          "sports": ["PADEL", "FOOTBALL_5"], "fromPriceCents": 2400000}]
                        """.formatted(club), JsonCompareMode.STRICT));
    }

    @Test
    void aClubWithoutCourtsHasNoSportsAndNoPrice() throws Exception {
        UUID club = data.club().insert();
        data.priceRule(club).insert();

        mvc.perform(get("/api/v1/clubs"))
                .andExpect(jsonPath("$[0].sports").value(hasSize(0)))
                .andExpect(jsonPath("$[0].fromPriceCents").value(nullValue()));
    }

    @Test
    void filtersByCityInAnyCaseAndBySport() throws Exception {
        UUID cordoba = data.club().slug("cordoba").city("Córdoba").insert();
        UUID salta = data.club().slug("salta").city("Salta").insert();
        data.court(cordoba).sport(Sport.PADEL).insert();
        data.court(salta).sport(Sport.TENNIS).insert();
        data.court(salta).sport(Sport.PADEL).inactive().insert();

        mvc.perform(get("/api/v1/clubs").param("city", "córdoba"))
                .andExpect(jsonPath("$[*].slug").value(contains("cordoba")));
        mvc.perform(get("/api/v1/clubs").param("sport", "TENNIS"))
                .andExpect(jsonPath("$[*].slug").value(contains("salta")));
        // An inactive court does not make a club offer its sport.
        mvc.perform(get("/api/v1/clubs").param("sport", "PADEL"))
                .andExpect(jsonPath("$[*].slug").value(contains("cordoba")));
        mvc.perform(get("/api/v1/clubs").param("city", "Salta").param("sport", "PADEL"))
                .andExpect(jsonPath("$").value(hasSize(0)));
    }

    @Test
    void showsThePublicPageOfAClub() throws Exception {
        UUID club = data.club().slug("club-demo").name("Club Demo").insert();
        UUID second = data.court(club).name("Cancha 2").displayOrder(2).insert();
        UUID first = data.court(club).name("Fútbol 5").sport(Sport.FOOTBALL_5).slotMinutes(60).displayOrder(1)
                .insert();
        data.court(club).name("Old court").inactive().insert();
        data.openingHours(club, 6, 540, 1530);
        data.openingHours(club, 1, 540, 1440);

        mvc.perform(get("/api/v1/clubs/club-demo"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {"id": "%s", "slug": "club-demo", "name": "Club Demo", "description": null,
                         "address": "Av. Siempreviva 742", "city": "Córdoba", "phone": null,
                         "timezone": "America/Argentina/Cordoba", "currency": "ARS",
                         "courts": [
                           {"id": "%s", "name": "Fútbol 5", "sport": "FOOTBALL_5", "indoor": false,
                            "slotMinutes": 60},
                           {"id": "%s", "name": "Cancha 2", "sport": "PADEL", "indoor": false, "slotMinutes": 90}],
                         "openingHours": [
                           {"weekday": 1, "opensMinute": 540, "closesMinute": 1440},
                           {"weekday": 6, "opensMinute": 540, "closesMinute": 1530}],
                         "policy": {"depositPercent": 30, "holdMinutes": 10, "cancellationDeadlineHours": 24,
                           "guestBookingWindowDays": 7, "memberBookingWindowDays": 14, "loyaltyEnabled": false,
                           "loyaltyMinCompleted": 5, "loyaltyDepositPercent": 15}}
                        """.formatted(club, first, second), JsonCompareMode.STRICT));
    }

    @Test
    void anInactiveOrUnknownClubHasNoPublicPage() throws Exception {
        data.club().slug("closed").inactive().insert();

        for (String slug : List.of("closed", "nowhere")) {
            mvc.perform(get("/api/v1/clubs/" + slug))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
    }

    @Test
    void aDemoClubIsNotListedButItsPageWorks() throws Exception {
        data.club().slug("demo-1").demoUntil(Instant.parse("2027-02-01T00:00:00Z")).insert();

        mvc.perform(get("/api/v1/clubs/demo-1")).andExpect(status().isOk());
    }

    @Test
    void otherModulesReadClubsAndCourtsThroughTheDirectory() {
        UUID club = data.club().slug("closed").inactive().insert();
        UUID active = data.court(club).displayOrder(1).insert();
        UUID inactive = data.court(club).inactive().displayOrder(2).insert();

        ClubInfo info = directory.byId(club);

        assertThat(info.active()).isFalse();
        assertThat(info.zone().getId()).isEqualTo("America/Argentina/Cordoba");
        assertThat(info.policy().depositPercent()).isEqualTo(30);
        assertThat(directory.courts(club, false)).extracting(CourtInfo::id).containsExactly(active);
        assertThat(directory.courts(club, true)).extracting(CourtInfo::id).containsExactly(active, inactive);
        assertThat(errorOf(() -> directory.bySlug("closed"))).isEqualTo(ErrorCode.NOT_FOUND);
        assertThat(errorOf(() -> directory.byId(UUID.randomUUID()))).isEqualTo(ErrorCode.NOT_FOUND);
    }

    @Test
    void identityReadsClubLabels() {
        UUID club = data.club().slug("closed").name("Club Closed").inactive().insert();

        assertThat(labels.of(List.of(club, UUID.randomUUID())))
                .containsExactlyEntriesOf(Map.of(club, new ClubLabel("closed", "Club Closed")));
        assertThat(labels.of(List.of())).isEmpty();
    }

    private static ErrorCode errorOf(Runnable action) {
        return catchThrowableOfType(ApiException.class, action::run).code();
    }
}
