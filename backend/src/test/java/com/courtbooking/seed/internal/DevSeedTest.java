package com.courtbooking.seed.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.courtbooking.testing.IntegrationTest;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.json.JsonCompareMode;
import org.springframework.test.web.servlet.MockMvc;

@ActiveProfiles({"dev", "test"})
class DevSeedTest extends IntegrationTest {

    @Autowired
    private DevSeed devSeed;

    @Autowired
    private DevSeedRunner runner;

    @Autowired
    private MockMvc mvc;

    @Test
    void seedsClubDemoClubNorteAndDemoUsersWithBcryptPasswords() throws Exception {
        runner.run(null);

        mvc.perform(get("/api/v1/clubs"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        [
                          {
                            "id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0001",
                            "slug": "club-demo",
                            "name": "Club Demo",
                            "city": "Córdoba",
                            "sports": ["PADEL", "FOOTBALL_5"],
                            "fromPriceCents": 2400000
                          },
                          {
                            "id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0002",
                            "slug": "club-norte",
                            "name": "Club Norte",
                            "city": "Córdoba",
                            "sports": ["PADEL", "TENNIS"],
                            "fromPriceCents": 2800000
                          }
                        ]
                        """, JsonCompareMode.STRICT));

        mvc.perform(get("/api/v1/clubs/club-demo"))
                .andExpect(status().isOk())
                .andExpect(content().json("""
                        {
                          "id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0001",
                          "slug": "club-demo",
                          "name": "Club Demo",
                          "description": "Tres canchas en barrio General Paz.",
                          "address": "Av. 24 de Septiembre 1500",
                          "city": "Córdoba",
                          "phone": "+54 351 555 0100",
                          "timezone": "America/Argentina/Cordoba",
                          "currency": "ARS",
                          "courts": [
                            {"id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c00c1", "name": "Cancha 1", "sport": "PADEL", "indoor": true, "slotMinutes": 90},
                            {"id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c00c2", "name": "Cancha 2", "sport": "PADEL", "indoor": false, "slotMinutes": 90},
                            {"id": "7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c00c3", "name": "Fútbol 5", "sport": "FOOTBALL_5", "indoor": false, "slotMinutes": 60}
                          ],
                          "openingHours": [
                            {"weekday": 1, "opensMinute": 540, "closesMinute": 1440},
                            {"weekday": 2, "opensMinute": 540, "closesMinute": 1440},
                            {"weekday": 3, "opensMinute": 540, "closesMinute": 1440},
                            {"weekday": 4, "opensMinute": 540, "closesMinute": 1440},
                            {"weekday": 5, "opensMinute": 540, "closesMinute": 1440},
                            {"weekday": 6, "opensMinute": 540, "closesMinute": 1530},
                            {"weekday": 7, "opensMinute": 540, "closesMinute": 1530}
                          ],
                          "policy": {
                            "depositPercent": 30,
                            "holdMinutes": 10,
                            "cancellationDeadlineHours": 24,
                            "guestBookingWindowDays": 7,
                            "memberBookingWindowDays": 14,
                            "loyaltyEnabled": true,
                            "loyaltyMinCompleted": 5,
                            "loyaltyDepositPercent": 15
                          }
                        }
                        """, JsonCompareMode.STRICT));

        BCryptPasswordEncoder encoder = new BCryptPasswordEncoder();
        for (String email : List.of("owner@example.com", "staff@example.com", "player@example.com")) {
            String hash = jdbc.sql("SELECT password_hash FROM app_user WHERE email = :email")
                    .param("email", email)
                    .query(String.class)
                    .single();
            assertThat(encoder.matches(DevSeed.DEMO_PASSWORD, hash))
                    .as("BCrypt hash matches demo-password for %s", email)
                    .isTrue();
        }

        List<String> demoMemberSlugs = jdbc.sql("""
                        SELECT c.slug
                        FROM club_member m
                        JOIN club c ON c.id = m.club_id
                        JOIN app_user u ON u.id = m.user_id
                        WHERE u.email IN ('owner@example.com', 'staff@example.com')
                        ORDER BY c.slug
                        """)
                .query(String.class)
                .list();
        assertThat(demoMemberSlugs).containsExactly("club-demo", "club-demo");
    }

    @Test
    void runningTheSeedTwiceChangesNothing() {
        devSeed.seed();
        Map<String, Long> countsAfterFirst = rowCounts();
        String ownerHashAfterFirst = jdbc.sql("SELECT password_hash FROM app_user WHERE email = 'owner@example.com'")
                .query(String.class)
                .single();

        devSeed.seed();

        assertThat(rowCounts()).containsExactlyEntriesOf(countsAfterFirst);
        assertThat(jdbc.sql("SELECT password_hash FROM app_user WHERE email = 'owner@example.com'")
                .query(String.class)
                .single()).isEqualTo(ownerHashAfterFirst);
    }

    private Map<String, Long> rowCounts() {
        return Map.of(
                "app_user", count("app_user"),
                "club", count("club"),
                "club_member", count("club_member"),
                "court", count("court"),
                "opening_hours", count("opening_hours"),
                "price_rule", count("price_rule"));
    }
}
