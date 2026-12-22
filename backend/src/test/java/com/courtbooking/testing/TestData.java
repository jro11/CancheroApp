package com.courtbooking.testing;

import com.courtbooking.api.model.BookingKind;
import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.api.model.Sport;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.shared.Ids;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.jdbc.core.simple.JdbcClient;

/**
 * Creates rows for tests. It writes SQL instead of using entities, so a test of one
 * module can prepare data of another without depending on its internals.
 *
 * <pre>
 * UUID club = data.club().slug("club-norte").insert();
 * UUID court = data.court(club).sport(Sport.TENNIS).insert();
 * </pre>
 */
@TestComponent
public class TestData {

    private static final AtomicInteger SEQUENCE = new AtomicInteger();

    private final JdbcClient jdbc;
    private final Clock clock;

    TestData(JdbcClient jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    /** Empties every table except the migration history. */
    public void deleteAll() {
        String tables = jdbc.sql("""
                        SELECT string_agg(quote_ident(tablename), ', ') FROM pg_tables
                        WHERE schemaname = 'public' AND tablename <> 'flyway_schema_history'
                        """)
                .query(String.class)
                .single();
        jdbc.sql("TRUNCATE " + tables + " CASCADE").update();
    }

    public UUID user(String email) {
        return user(email, "Test Player");
    }

    public UUID user(String email, String fullName) {
        UUID id = Ids.next();
        jdbc.sql("""
                        INSERT INTO app_user (id, email, password_hash, full_name, locale, created_at)
                        VALUES (:id, :email, 'not-a-real-hash', :fullName, 'es', :now)
                        """)
                .param("id", id)
                .param("email", email)
                .param("fullName", fullName)
                .param("now", now())
                .update();
        return id;
    }

    public void member(UUID clubId, UUID userId, ClubRole role) {
        jdbc.sql("""
                        INSERT INTO club_member (club_id, user_id, role, created_at)
                        VALUES (:clubId, :userId, :role, :now)
                        """)
                .param("clubId", clubId)
                .param("userId", userId)
                .param("role", role.name())
                .param("now", now())
                .update();
    }

    public ClubBuilder club() {
        return new ClubBuilder();
    }

    public CourtBuilder court(UUID clubId) {
        return new CourtBuilder(clubId);
    }

    public void openingHours(UUID clubId, int weekday, int opensMinute, int closesMinute) {
        jdbc.sql("""
                        INSERT INTO opening_hours (club_id, weekday, opens_minute, closes_minute)
                        VALUES (:clubId, :weekday, :opens, :closes)
                        """)
                .param("clubId", clubId)
                .param("weekday", weekday)
                .param("opens", opensMinute)
                .param("closes", closesMinute)
                .update();
    }

    public PriceRuleBuilder priceRule(UUID clubId) {
        return new PriceRuleBuilder(clubId);
    }

    /** A payment just created for the booking. */
    public UUID payment(UUID bookingId) {
        UUID id = Ids.next();
        jdbc.sql("""
                        INSERT INTO payment (id, booking_id, club_id, provider, status, amount_cents, currency,
                            created_at, updated_at)
                        SELECT :id, :bookingId, club_id, 'FAKE', 'CREATED', 720000, 'ARS', :now, :now
                        FROM booking WHERE booking.id = :bookingId
                        """)
                .param("id", id)
                .param("bookingId", bookingId)
                .param("now", now())
                .update();
        return id;
    }

    public BookingBuilder booking(UUID clubId, UUID courtId) {
        return new BookingBuilder(clubId, courtId);
    }

    private OffsetDateTime now() {
        return utc(clock.instant());
    }

    private static OffsetDateTime utc(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }

    public final class ClubBuilder {

        private final int number = SEQUENCE.incrementAndGet();
        private String slug = "club-" + number;
        private String name = "Club " + number;
        private String city = "Córdoba";
        private boolean active = true;
        private Instant demoExpiresAt;

        public ClubBuilder slug(String slug) {
            this.slug = slug;
            return this;
        }

        public ClubBuilder name(String name) {
            this.name = name;
            return this;
        }

        public ClubBuilder city(String city) {
            this.city = city;
            return this;
        }

        public ClubBuilder inactive() {
            this.active = false;
            return this;
        }

        public ClubBuilder demoUntil(Instant expiresAt) {
            this.demoExpiresAt = expiresAt;
            return this;
        }

        public UUID insert() {
            UUID id = Ids.next();
            jdbc.sql("""
                            INSERT INTO club (id, slug, name, address, city, active, demo_expires_at, created_at)
                            VALUES (:id, :slug, :name, 'Av. Siempreviva 742', :city, :active, :demo, :now)
                            """)
                    .param("id", id)
                    .param("slug", slug)
                    .param("name", name)
                    .param("city", city)
                    .param("active", active)
                    .param("demo", demoExpiresAt == null ? null : utc(demoExpiresAt))
                    .param("now", now())
                    .update();
            return id;
        }
    }

    public final class CourtBuilder {

        private final UUID clubId;
        private String name = "Cancha " + SEQUENCE.incrementAndGet();
        private Sport sport = Sport.PADEL;
        private int slotMinutes = 90;
        private boolean active = true;
        private int displayOrder;

        private CourtBuilder(UUID clubId) {
            this.clubId = clubId;
        }

        public CourtBuilder name(String name) {
            this.name = name;
            return this;
        }

        public CourtBuilder sport(Sport sport) {
            this.sport = sport;
            return this;
        }

        public CourtBuilder slotMinutes(int slotMinutes) {
            this.slotMinutes = slotMinutes;
            return this;
        }

        public CourtBuilder inactive() {
            this.active = false;
            return this;
        }

        public CourtBuilder displayOrder(int displayOrder) {
            this.displayOrder = displayOrder;
            return this;
        }

        public UUID insert() {
            UUID id = Ids.next();
            jdbc.sql("""
                            INSERT INTO court (id, club_id, name, sport, slot_minutes, active, display_order)
                            VALUES (:id, :clubId, :name, :sport, :slot, :active, :order)
                            """)
                    .param("id", id)
                    .param("clubId", clubId)
                    .param("name", name)
                    .param("sport", sport.name())
                    .param("slot", slotMinutes)
                    .param("active", active)
                    .param("order", displayOrder)
                    .update();
            return id;
        }
    }

    public final class PriceRuleBuilder {

        private final UUID clubId;
        private UUID courtId;
        private List<Integer> weekdays = List.of(1, 2, 3, 4, 5, 6, 7);
        private int startsMinute;
        private int endsMinute = 1800;
        private long priceCents = 2_400_000;

        private PriceRuleBuilder(UUID clubId) {
            this.clubId = clubId;
        }

        public PriceRuleBuilder court(UUID courtId) {
            this.courtId = courtId;
            return this;
        }

        public PriceRuleBuilder weekdays(Integer... weekdays) {
            this.weekdays = List.of(weekdays);
            return this;
        }

        public PriceRuleBuilder between(int startsMinute, int endsMinute) {
            this.startsMinute = startsMinute;
            this.endsMinute = endsMinute;
            return this;
        }

        public PriceRuleBuilder price(long priceCents) {
            this.priceCents = priceCents;
            return this;
        }

        public UUID insert() {
            UUID id = Ids.next();
            jdbc.sql("""
                            INSERT INTO price_rule
                                (id, club_id, court_id, name, weekdays, starts_minute, ends_minute, price_cents)
                            VALUES
                                (:id, :clubId, :courtId, 'Rule', CAST(:weekdays AS smallint[]), :starts, :ends, :price)
                            """)
                    .param("id", id)
                    .param("clubId", clubId)
                    .param("courtId", courtId)
                    .param("weekdays", "{" + String.join(",", weekdays.stream().map(String::valueOf).toList()) + "}")
                    .param("starts", startsMinute)
                    .param("ends", endsMinute)
                    .param("price", priceCents)
                    .update();
            return id;
        }
    }

    public final class BookingBuilder {

        private final UUID clubId;
        private final UUID courtId;
        private BookingKind kind = BookingKind.MANUAL;
        private BookingStatus status = BookingStatus.CONFIRMED;
        private Instant startsAt = clock.instant().plus(Duration.ofDays(1));
        private Instant endsAt;

        private BookingBuilder(UUID clubId, UUID courtId) {
            this.clubId = clubId;
            this.courtId = courtId;
        }

        public BookingBuilder status(BookingStatus status) {
            this.status = status;
            return this;
        }

        public BookingBuilder block() {
            this.kind = BookingKind.BLOCK;
            return this;
        }

        public BookingBuilder between(Instant startsAt, Instant endsAt) {
            this.startsAt = startsAt;
            this.endsAt = endsAt;
            return this;
        }

        public UUID insert() {
            UUID id = Ids.next();
            Instant end = endsAt != null ? endsAt : startsAt.plus(Duration.ofMinutes(90));
            jdbc.sql("""
                            INSERT INTO booking (id, reference, club_id, court_id, kind, status, starts_at, ends_at,
                                customer_name, hold_expires_at, created_at, updated_at)
                            VALUES (:id, :reference, :clubId, :courtId, :kind, :status, :startsAt, :endsAt,
                                :customer, :holdExpiresAt, :now, :now)
                            """)
                    .param("id", id)
                    .param("reference", reference(SEQUENCE.incrementAndGet()))
                    .param("clubId", clubId)
                    .param("courtId", courtId)
                    .param("kind", kind.name())
                    .param("status", status.name())
                    .param("startsAt", utc(startsAt))
                    .param("endsAt", utc(end))
                    .param("customer", kind == BookingKind.BLOCK ? null : "Ana Gómez")
                    .param("holdExpiresAt", status == BookingStatus.PENDING_PAYMENT
                            ? utc(clock.instant().plus(Duration.ofMinutes(10))) : null)
                    .param("now", now())
                    .update();
            return id;
        }
    }

    /** Eight characters of the alphabet the schema allows: no I, O, 0 or 1. */
    private static String reference(int number) {
        String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        StringBuilder reference = new StringBuilder("AAAAAAAA");
        for (int i = 7; number > 0; i--, number /= alphabet.length()) {
            reference.setCharAt(i, alphabet.charAt(number % alphabet.length()));
        }
        return reference.toString();
    }
}
