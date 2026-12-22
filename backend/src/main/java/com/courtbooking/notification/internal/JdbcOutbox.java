package com.courtbooking.notification.internal;

import com.courtbooking.shared.Ids;
import com.courtbooking.shared.Outbox;
import com.courtbooking.shared.OutboxMessage;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

@Component
class JdbcOutbox implements Outbox {

    private final JdbcClient jdbc;
    private final JsonMapper json;
    private final Clock clock;

    JdbcOutbox(JdbcClient jdbc, JsonMapper json, Clock clock) {
        this.jdbc = jdbc;
        this.json = json;
        this.clock = clock;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void enqueue(OutboxMessage message) {
        // SQL, not JPA: a repeated dedupe_key has to be skipped without failing the transaction.
        jdbc.sql("""
                        INSERT INTO outbox_message
                            (id, type, recipient, locale, payload, dedupe_key, available_at, created_at)
                        VALUES
                            (:id, :type, :recipient, :locale, CAST(:payload AS jsonb), :dedupeKey,
                             :availableAt, :createdAt)
                        ON CONFLICT (dedupe_key) DO NOTHING
                        """)
                .param("id", Ids.next())
                .param("type", message.type())
                .param("recipient", message.recipient())
                .param("locale", message.locale().getLanguage())
                .param("payload", json.writeValueAsString(message.payload()))
                .param("dedupeKey", message.dedupeKey())
                .param("availableAt", utc(message.availableAt()))
                .param("createdAt", utc(clock.instant()))
                .update();
    }

    /** The PostgreSQL driver does not accept an Instant. */
    private static OffsetDateTime utc(Instant instant) {
        return instant.atOffset(ZoneOffset.UTC);
    }
}
