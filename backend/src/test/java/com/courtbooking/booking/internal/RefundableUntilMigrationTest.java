package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.testing.IntegrationTest;
import java.time.OffsetDateTime;
import java.util.AbstractMap.SimpleEntry;
import java.util.LinkedHashMap;
import java.util.Map;
import org.flywaydb.core.Flyway;
import org.flywaydb.core.api.MigrationVersion;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.datasource.DriverManagerDataSource;

/** The column arrives in a database that already has bookings: its own database, migrated in two steps. */
class RefundableUntilMigrationTest extends IntegrationTest {

    private static final String DATABASE = "refundable_until_migration";
    private static final String VERSION_BEFORE = "202612221730";

    @BeforeEach
    void createDatabase() {
        dropDatabase();
        jdbc.sql("CREATE DATABASE " + DATABASE).update();
    }

    @AfterEach
    void dropDatabase() {
        jdbc.sql("DROP DATABASE IF EXISTS " + DATABASE + " WITH (FORCE)").update();
    }

    @Test
    void ac_03_16_theMigrationFillsTheOnlineBookingsThatAlreadyExist() {
        DriverManagerDataSource database = new DriverManagerDataSource(
                POSTGRES.getJdbcUrl().replace("/" + POSTGRES.getDatabaseName(), "/" + DATABASE),
                POSTGRES.getUsername(), POSTGRES.getPassword());
        Flyway.configure().dataSource(database).target(MigrationVersion.fromVersion(VERSION_BEFORE)).load().migrate();
        JdbcClient before = JdbcClient.create(database);
        before.sql("""
                INSERT INTO club (id, slug, name, address, city, cancellation_deadline_hours) VALUES
                    ('00000000-0000-7000-8000-000000000001', 'day-before', 'A', 'Street 1', 'Córdoba', 24),
                    ('00000000-0000-7000-8000-000000000002', 'week-before', 'B', 'Street 2', 'Córdoba', 168);
                INSERT INTO court (id, club_id, name, sport, slot_minutes) VALUES
                    ('00000000-0000-7000-8000-000000000011', '00000000-0000-7000-8000-000000000001', 'C', 'PADEL', 90),
                    ('00000000-0000-7000-8000-000000000012', '00000000-0000-7000-8000-000000000002', 'C', 'PADEL', 90);
                INSERT INTO booking (id, reference, club_id, court_id, kind, status, starts_at, ends_at,
                    customer_name, customer_email) VALUES
                    ('00000000-0000-7000-8000-000000000021', 'AAAAAAA2', '00000000-0000-7000-8000-000000000001',
                        '00000000-0000-7000-8000-000000000011', 'ONLINE', 'CONFIRMED',
                        '2027-01-10T22:00:00Z', '2027-01-10T23:30:00Z', 'Ana', 'ana@example.com'),
                    ('00000000-0000-7000-8000-000000000022', 'AAAAAAA3', '00000000-0000-7000-8000-000000000002',
                        '00000000-0000-7000-8000-000000000012', 'ONLINE', 'CANCELLED',
                        '2027-01-10T22:00:00Z', '2027-01-10T23:30:00Z', 'Ana', 'ana@example.com'),
                    ('00000000-0000-7000-8000-000000000023', 'AAAAAAA4', '00000000-0000-7000-8000-000000000001',
                        '00000000-0000-7000-8000-000000000011', 'MANUAL', 'CONFIRMED',
                        '2027-01-11T22:00:00Z', '2027-01-11T23:30:00Z', 'Team', NULL),
                    ('00000000-0000-7000-8000-000000000024', 'AAAAAAA5', '00000000-0000-7000-8000-000000000001',
                        '00000000-0000-7000-8000-000000000011', 'BLOCK', 'CONFIRMED',
                        '2027-01-12T22:00:00Z', '2027-01-12T23:30:00Z', NULL, NULL);
                """).update();

        Flyway.configure().dataSource(database).load().migrate();

        Map<String, String> deadlines = new LinkedHashMap<>();
        before.sql("SELECT reference, refundable_until FROM booking ORDER BY reference").query(result -> {
            OffsetDateTime deadline = result.getObject("refundable_until", OffsetDateTime.class);
            deadlines.put(result.getString("reference"), deadline == null ? null : deadline.toInstant().toString());
        });
        assertThat(deadlines).containsExactly(
                Map.entry("AAAAAAA2", "2027-01-09T22:00:00Z"),
                Map.entry("AAAAAAA3", "2027-01-03T22:00:00Z"),
                new SimpleEntry<>("AAAAAAA4", null),
                new SimpleEntry<>("AAAAAAA5", null));
    }
}
