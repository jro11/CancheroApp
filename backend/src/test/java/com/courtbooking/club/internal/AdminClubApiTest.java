package com.courtbooking.club.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.courtbooking.api.model.Sport;
import com.courtbooking.club.PricedSlot;
import com.courtbooking.club.SlotCatalog;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.testing.IntegrationTest;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class AdminClubApiTest extends IntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private SlotCatalog slotCatalog;

    private UUID clubA;
    private UUID clubB;
    private UUID ownerA;
    private UUID staffA;
    private UUID ownerB;
    private UUID courtA;
    private UUID courtB;
    private UUID ruleA;
    private UUID ruleB;

    @BeforeEach
    void setUpClubs() {
        clubA = data.club().slug("club-a").name("Club A").insert();
        clubB = data.club().slug("club-b").name("Club B").insert();
        ownerA = data.user("owner-a@example.com", "Owner A");
        staffA = data.user("staff-a@example.com", "Staff A");
        ownerB = data.user("owner-b@example.com", "Owner B");
        data.member(clubA, ownerA, ClubRole.OWNER);
        data.member(clubA, staffA, ClubRole.STAFF);
        data.member(clubB, ownerB, ClubRole.OWNER);
        courtA = data.court(clubA).name("Cancha A1").sport(Sport.PADEL).slotMinutes(90).displayOrder(1).insert();
        courtB = data.court(clubB).name("Cancha B1").sport(Sport.PADEL).slotMinutes(90).displayOrder(1).insert();
        ruleA = data.priceRule(clubA).court(courtA).price(2_400_000).insert();
        ruleB = data.priceRule(clubB).court(courtB).price(2_800_000).insert();
    }

    @Test
    void staffAndOwnerCanGetClubAndOwnerCanUpdateSettingsAndPolicy() throws Exception {
        mvc.perform(as(get("/api/v1/admin/clubs/" + clubA), staffA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Club A"));

        String validUpdate = """
                {
                  "name": "Club A Renovado",
                  "description": "Canchas cubiertas",
                  "address": "Av. Colón 1234",
                  "city": "Córdoba",
                  "phone": "+54 351 555 0199",
                  "policy": {
                    "depositPercent": 40,
                    "holdMinutes": 15,
                    "cancellationDeadlineHours": 12,
                    "guestBookingWindowDays": 7,
                    "memberBookingWindowDays": 21,
                    "loyaltyEnabled": true,
                    "loyaltyMinCompleted": 4,
                    "loyaltyDepositPercent": 20
                  }
                }
                """;

        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA), staffA)
                        .contentType(MediaType.APPLICATION_JSON).content(validUpdate))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN"));

        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(validUpdate))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Club A Renovado"))
                .andExpect(jsonPath("$.policy.depositPercent").value(40))
                .andExpect(jsonPath("$.policy.loyaltyEnabled").value(true));

        assertThat(auditActions(clubA)).contains("club.updated");
    }

    @Test
    void rejectsInvalidPolicyConstraintsOnClubUpdate() throws Exception {
        // memberBookingWindowDays < guestBookingWindowDays
        String smallerMemberWindow = """
                {
                  "name": "Club A", "description": null, "address": "Av. 123", "city": "Córdoba", "phone": null,
                  "policy": {
                    "depositPercent": 30, "holdMinutes": 10, "cancellationDeadlineHours": 24,
                    "guestBookingWindowDays": 14, "memberBookingWindowDays": 7,
                    "loyaltyEnabled": false, "loyaltyMinCompleted": 5, "loyaltyDepositPercent": 15
                  }
                }
                """;
        // loyaltyDepositPercent > depositPercent
        String higherLoyaltyDeposit = """
                {
                  "name": "Club A", "description": null, "address": "Av. 123", "city": "Córdoba", "phone": null,
                  "policy": {
                    "depositPercent": 20, "holdMinutes": 10, "cancellationDeadlineHours": 24,
                    "guestBookingWindowDays": 7, "memberBookingWindowDays": 14,
                    "loyaltyEnabled": true, "loyaltyMinCompleted": 5, "loyaltyDepositPercent": 25
                  }
                }
                """;

        for (String body : List.of(smallerMemberWindow, higherLoyaltyDeposit)) {
            mvc.perform(as(put("/api/v1/admin/clubs/" + clubA), ownerA)
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        }
    }

    @Test
    void managesCourtsIncludingInactiveAndRejectsDuplicateNames() throws Exception {
        UUID inactive = data.court(clubA).name("Cancha Vieja").inactive().displayOrder(2).insert();

        mvc.perform(as(get("/api/v1/admin/clubs/" + clubA + "/courts"), staffA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].id").value(contains(courtA.toString(), inactive.toString())));

        String createBody = """
                {"name": "Cancha Nueva", "sport": "TENNIS", "indoor": true, "slotMinutes": 60, "active": true, "displayOrder": 3}
                """;
        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/courts"), staffA)
                        .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isForbidden());

        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/courts"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Cancha Nueva"))
                .andExpect(jsonPath("$.slotMinutes").value(60));

        // Duplicate name -> 409 CONFLICT
        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/courts"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(createBody))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CONFLICT"));

        // Deactivate courtA
        String deactivateBody = """
                {"name": "Cancha A1", "sport": "PADEL", "indoor": true, "slotMinutes": 90, "active": false, "displayOrder": 1}
                """;
        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA + "/courts/" + courtA), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(deactivateBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));

        assertThat(auditActions(clubA)).contains("court.created", "court.updated");
    }

    @Test
    void replacesOpeningHoursAndValidatesRangesAndDuplicateWeekdays() throws Exception {
        String validWeek = """
                [
                  {"weekday": 5, "opensMinute": 540, "closesMinute": 1530},
                  {"weekday": 1, "opensMinute": 540, "closesMinute": 1440}
                ]
                """;

        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA + "/opening-hours"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(validWeek))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].weekday").value(contains(1, 5)))
                .andExpect(jsonPath("$[1].closesMinute").value(1530));

        // Duplicate weekday -> 400
        String duplicate = """
                [
                  {"weekday": 1, "opensMinute": 540, "closesMinute": 1200},
                  {"weekday": 1, "opensMinute": 1200, "closesMinute": 1440}
                ]
                """;
        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA + "/opening-hours"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(duplicate))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        // closesMinute <= opensMinute -> 400
        String inverted = """
                [{"weekday": 2, "opensMinute": 1000, "closesMinute": 1000}]
                """;
        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA + "/opening-hours"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(inverted))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        assertThat(auditActions(clubA)).contains("opening_hours.replaced");
    }

    @Test
    void addingAPriceRuleImmediatelyUpdatesSlotCatalogPrices() throws Exception {
        data.openingHours(clubA, 5, 1080, 1260); // Friday 18:00-21:00
        LocalDate friday = LocalDate.of(2027, 1, 8);

        String peakRule = """
                {
                  "name": "Viernes noche",
                  "courtId": null,
                  "weekdays": [5],
                  "startsMinute": 1080,
                  "endsMinute": 1800,
                  "priceCents": 3900000,
                  "priority": 10
                }
                """;

        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/price-rules"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(peakRule))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.priceCents").value(3_900_000));

        List<PricedSlot> slots = slotCatalog.slots(clubA, friday);
        assertThat(slots).containsExactly(
                new PricedSlot(courtA, Instant.parse("2027-01-08T21:00:00Z"),
                        Instant.parse("2027-01-08T22:30:00Z"), 3_900_000),
                new PricedSlot(courtA, Instant.parse("2027-01-08T22:30:00Z"),
                        Instant.parse("2027-01-09T00:00:00Z"), 3_900_000));

        // Update and delete existing ruleA
        String updateRule = """
                {
                  "name": "Base actualizada",
                  "courtId": "%s",
                  "weekdays": [1, 2, 3, 4, 5],
                  "startsMinute": 540,
                  "endsMinute": 1440,
                  "priceCents": 2600000,
                  "priority": 1
                }
                """.formatted(courtA);
        mvc.perform(as(put("/api/v1/admin/clubs/" + clubA + "/price-rules/" + ruleA), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(updateRule))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.priceCents").value(2_600_000));

        mvc.perform(as(delete("/api/v1/admin/clubs/" + clubA + "/price-rules/" + ruleA), ownerA))
                .andExpect(status().isNoContent());

        mvc.perform(as(get("/api/v1/admin/clubs/" + clubA + "/price-rules"), staffA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));

        assertThat(auditActions(clubA)).contains("price_rule.created", "price_rule.updated", "price_rule.deleted");
    }

    @Test
    void ac_02_06_rejectsPriceRuleUsingACourtOfAnotherClub() throws Exception {
        String foreignCourtRule = """
                {
                  "name": "Regla cruzada",
                  "courtId": "%s",
                  "weekdays": [1, 2, 3],
                  "startsMinute": 540,
                  "endsMinute": 1440,
                  "priceCents": 2500000,
                  "priority": 0
                }
                """.formatted(courtA);

        mvc.perform(as(post("/api/v1/admin/clubs/" + clubB + "/price-rules"), ownerB)
                        .contentType(MediaType.APPLICATION_JSON).content(foreignCourtRule))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));

        mvc.perform(as(put("/api/v1/admin/clubs/" + clubB + "/price-rules/" + ruleB), ownerB)
                        .contentType(MediaType.APPLICATION_JSON).content(foreignCourtRule))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("NOT_FOUND"));
    }

    @Test
    void ac_02_05_managesTeamMembersAndPreventsRemovingLastOwner() throws Exception {
        UUID candidate = data.user("new-staff@example.com", "New Staff");

        mvc.perform(as(get("/api/v1/admin/clubs/" + clubA + "/members"), staffA))
                .andExpect(status().isForbidden());

        mvc.perform(as(get("/api/v1/admin/clubs/" + clubA + "/members"), ownerA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(2)));

        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/members"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "new-staff@example.com", "role": "STAFF"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.userId").value(candidate.toString()));

        mvc.perform(as(post("/api/v1/admin/clubs/" + clubA + "/members"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "missing@example.com", "role": "STAFF"}
                                """))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("USER_NOT_FOUND"));

        // Removing the only owner -> 409 LAST_OWNER
        mvc.perform(as(delete("/api/v1/admin/clubs/" + clubA + "/members/" + ownerA), ownerA))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("LAST_OWNER"));

        // Removing staff -> 204
        mvc.perform(as(delete("/api/v1/admin/clubs/" + clubA + "/members/" + candidate), ownerA))
                .andExpect(status().isNoContent());

        assertThat(auditActions(clubA)).contains("member.added", "member.removed");
        String addedAuditData = jdbc.sql("""
                        SELECT data::text FROM audit_log
                        WHERE club_id = :clubId AND action = 'member.added'
                        """)
                .param("clubId", clubA)
                .query(String.class)
                .single();
        assertThat(addedAuditData).contains("STAFF").doesNotContain("new-staff@example.com");
    }

    @Test
    void parallelCourtCreationWithSameNameReturnsOneCreatedAndFiveConflicts() throws Exception {
        String body = """
                {"name": "Cancha Paralela", "sport": "PADEL", "indoor": true, "slotMinutes": 90, "active": true, "displayOrder": 5}
                """;

        List<Integer> statuses = runInParallel(6, i -> mvc.perform(as(
                        post("/api/v1/admin/clubs/" + clubA + "/courts"), ownerA)
                        .contentType(MediaType.APPLICATION_JSON).content(body))
                .andReturn().getResponse().getStatus());

        assertThat(statuses.stream().filter(s -> s == 201).count()).isEqualTo(1);
        assertThat(statuses.stream().filter(s -> s == 409).count()).isEqualTo(5);
        long stored = jdbc.sql("SELECT count(*) FROM court WHERE club_id = :clubId AND name = 'Cancha Paralela'")
                .param("clubId", clubA)
                .query(Long.class)
                .single();
        assertThat(stored).isEqualTo(1);
    }

    @Test
    void parallelOpeningHoursReplacementSucceedsForAllRequests() throws Exception {
        List<Integer> statuses = runInParallel(6, i -> {
            int closes = 1380 + (i * 10);
            String body = """
                    [
                      {"weekday": 1, "opensMinute": 540, "closesMinute": %d},
                      {"weekday": 5, "opensMinute": 540, "closesMinute": 1530}
                    ]
                    """.formatted(closes);
            return mvc.perform(as(
                            put("/api/v1/admin/clubs/" + clubA + "/opening-hours"), ownerA)
                            .contentType(MediaType.APPLICATION_JSON).content(body))
                    .andReturn().getResponse().getStatus();
        });

        assertThat(statuses).containsOnly(200);
        long rows = jdbc.sql("SELECT count(*) FROM opening_hours WHERE club_id = :clubId")
                .param("clubId", clubA)
                .query(Long.class)
                .single();
        assertThat(rows).isEqualTo(2);
    }

    @Test
    void everyAdminOperationReturnsNotFoundForAnotherClubAndForForeignEntityIds() throws Exception {
        String clubBody = """
                {
                  "name": "Club B", "description": null, "address": "Av. 123", "city": "Córdoba", "phone": null,
                  "policy": {
                    "depositPercent": 30, "holdMinutes": 10, "cancellationDeadlineHours": 24,
                    "guestBookingWindowDays": 7, "memberBookingWindowDays": 14,
                    "loyaltyEnabled": false, "loyaltyMinCompleted": 5, "loyaltyDepositPercent": 15
                  }
                }
                """;
        String courtBody = """
                {"name": "Cancha X", "sport": "PADEL", "indoor": false, "slotMinutes": 90, "active": true, "displayOrder": 0}
                """;
        String hoursBody = """
                [{"weekday": 1, "opensMinute": 540, "closesMinute": 1440}]
                """;
        String ruleBody = """
                {"name": "Base", "courtId": null, "weekdays": [1], "startsMinute": 540, "endsMinute": 1440, "priceCents": 2000000, "priority": 0}
                """;
        String memberBody = """
                {"email": "staff-a@example.com", "role": "STAFF"}
                """;

        // Owner of club A calling every operation on club B -> 404 NOT_FOUND
        List<MockHttpServletRequestBuilder> foreignClubRequests = List.of(
                get("/api/v1/admin/clubs/" + clubB),
                put("/api/v1/admin/clubs/" + clubB).contentType(MediaType.APPLICATION_JSON).content(clubBody),
                get("/api/v1/admin/clubs/" + clubB + "/courts"),
                post("/api/v1/admin/clubs/" + clubB + "/courts").contentType(MediaType.APPLICATION_JSON).content(courtBody),
                put("/api/v1/admin/clubs/" + clubB + "/courts/" + courtB).contentType(MediaType.APPLICATION_JSON).content(courtBody),
                put("/api/v1/admin/clubs/" + clubB + "/opening-hours").contentType(MediaType.APPLICATION_JSON).content(hoursBody),
                get("/api/v1/admin/clubs/" + clubB + "/price-rules"),
                post("/api/v1/admin/clubs/" + clubB + "/price-rules").contentType(MediaType.APPLICATION_JSON).content(ruleBody),
                put("/api/v1/admin/clubs/" + clubB + "/price-rules/" + ruleB).contentType(MediaType.APPLICATION_JSON).content(ruleBody),
                delete("/api/v1/admin/clubs/" + clubB + "/price-rules/" + ruleB),
                get("/api/v1/admin/clubs/" + clubB + "/members"),
                post("/api/v1/admin/clubs/" + clubB + "/members").contentType(MediaType.APPLICATION_JSON).content(memberBody),
                delete("/api/v1/admin/clubs/" + clubB + "/members/" + ownerB));

        for (MockHttpServletRequestBuilder request : foreignClubRequests) {
            mvc.perform(as(request, ownerA))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }

        // Owner of club A calling club A with entity IDs from club B in path or body -> 404 NOT_FOUND
        String ruleWithCourtB = """
                {"name": "Cross", "courtId": "%s", "weekdays": [1], "startsMinute": 540, "endsMinute": 1440, "priceCents": 2000000, "priority": 0}
                """.formatted(courtB);

        List<MockHttpServletRequestBuilder> foreignEntityRequests = List.of(
                put("/api/v1/admin/clubs/" + clubA + "/courts/" + courtB).contentType(MediaType.APPLICATION_JSON).content(courtBody),
                post("/api/v1/admin/clubs/" + clubA + "/price-rules").contentType(MediaType.APPLICATION_JSON).content(ruleWithCourtB),
                put("/api/v1/admin/clubs/" + clubA + "/price-rules/" + ruleB).contentType(MediaType.APPLICATION_JSON).content(ruleBody),
                put("/api/v1/admin/clubs/" + clubA + "/price-rules/" + ruleA).contentType(MediaType.APPLICATION_JSON).content(ruleWithCourtB),
                delete("/api/v1/admin/clubs/" + clubA + "/price-rules/" + ruleB),
                delete("/api/v1/admin/clubs/" + clubA + "/members/" + ownerB));

        for (MockHttpServletRequestBuilder request : foreignEntityRequests) {
            mvc.perform(as(request, ownerA))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("NOT_FOUND"));
        }
    }

    private static MockHttpServletRequestBuilder as(MockHttpServletRequestBuilder request, UUID userId) {
        return request.with(user(userId.toString())).with(csrf());
    }

    private List<String> auditActions(UUID clubId) {
        return jdbc.sql("SELECT action FROM audit_log WHERE club_id = :clubId ORDER BY created_at")
                .param("clubId", clubId)
                .query(String.class)
                .list();
    }

    private static List<Integer> runInParallel(int threads, IntTask task) throws Exception {
        CountDownLatch ready = new CountDownLatch(threads);
        CountDownLatch go = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newFixedThreadPool(threads)) {
            List<Future<Integer>> futures = new ArrayList<>();
            for (int i = 0; i < threads; i++) {
                int index = i;
                Callable<Integer> call = () -> {
                    ready.countDown();
                    go.await();
                    return task.run(index);
                };
                futures.add(executor.submit(call));
            }
            ready.await();
            go.countDown();
            List<Integer> results = new ArrayList<>(threads);
            for (Future<Integer> future : futures) {
                results.add(future.get());
            }
            return results;
        }
    }

    @FunctionalInterface
    private interface IntTask {
        int run(int index) throws Exception;
    }
}
