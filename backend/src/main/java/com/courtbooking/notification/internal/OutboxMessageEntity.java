package com.courtbooking.notification.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "outbox_message")
public class OutboxMessageEntity {

    @Id
    private UUID id;
    private String type;
    private String recipient;
    private Locale locale;
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> payload;
    private String dedupeKey;
    private Instant availableAt;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int attempts;
    @Enumerated(EnumType.STRING)
    private OutboxStatus status;
    private @Nullable String lastError;
    private Instant createdAt;
    private @Nullable Instant sentAt;

    protected OutboxMessageEntity() {
    }

    public UUID getId() {
        return id;
    }
}
