package com.courtbooking.notification.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.shared.Outbox;
import com.courtbooking.shared.OutboxMessage;
import com.courtbooking.testing.IntegrationTest;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Locale;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

class OutboxTest extends IntegrationTest {

    private static final Instant TOMORROW = Instant.parse("2027-01-09T15:00:00Z");

    @Autowired
    private Outbox outbox;

    @Autowired
    private TransactionTemplate transaction;

    @Test
    void savesAPendingMessage() {
        transaction.executeWithoutResult(status -> outbox.enqueue(message("booking-reminder:1")));

        Map<String, Object> row = jdbc.sql("""
                        SELECT type, recipient, locale, payload ->> 'startsAt' AS starts_at, dedupe_key,
                               status, attempts::int AS attempts
                        FROM outbox_message
                        """)
                .query()
                .singleRow();
        assertThat(row).containsEntry("type", "booking-reminder")
                .containsEntry("recipient", "ana@example.com")
                .containsEntry("locale", "en")
                .containsEntry("starts_at", "2027-01-09T15:00:00Z")
                .containsEntry("dedupe_key", "booking-reminder:1")
                .containsEntry("status", "PENDING")
                .containsEntry("attempts", 0);
        assertThat(time("available_at")).isEqualTo(TOMORROW);
        assertThat(time("created_at")).isEqualTo(clock.instant());
    }

    @Test
    void ignoresARepeatedKeyAndKeepsTheTransactionUsable() {
        transaction.executeWithoutResult(status -> outbox.enqueue(message("a")));

        transaction.executeWithoutResult(status -> {
            outbox.enqueue(message("a"));
            outbox.enqueue(message("b"));
        });

        assertThat(jdbc.sql("SELECT dedupe_key FROM outbox_message ORDER BY dedupe_key").query(String.class).list())
                .containsExactly("a", "b");
    }

    @Test
    void savesNothingWhenTheChangeIsRolledBack() {
        transaction.executeWithoutResult(status -> {
            outbox.enqueue(message("a"));
            status.setRollbackOnly();
        });

        assertThat(count("outbox_message")).isZero();
    }

    @Test
    void needsTheTransactionOfTheCaller() {
        assertThatThrownBy(() -> outbox.enqueue(message("a")))
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    private Instant time(String column) {
        return jdbc.sql("SELECT " + column + " FROM outbox_message")
                .query(OffsetDateTime.class)
                .single()
                .toInstant();
    }

    private static OutboxMessage message(String dedupeKey) {
        // A regional locale: the table only knows languages.
        return new OutboxMessage("booking-reminder", "ana@example.com", Locale.forLanguageTag("en-GB"), dedupeKey,
                TOMORROW, Map.of("startsAt", TOMORROW));
    }
}
