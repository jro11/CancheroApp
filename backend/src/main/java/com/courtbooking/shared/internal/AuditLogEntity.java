package com.courtbooking.shared.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "audit_log")
public class AuditLogEntity {

    @Id
    private UUID id;
    private UUID clubId;
    private @Nullable UUID actorUserId;
    private String action;
    private String entityType;
    private UUID entityId;
    @JdbcTypeCode(SqlTypes.JSON)
    private Map<String, Object> data;
    private Instant createdAt;

    protected AuditLogEntity() {
    }

    AuditLogEntity(UUID id, UUID clubId, @Nullable UUID actorUserId, String action, String entityType,
            UUID entityId, Map<String, Object> data, Instant createdAt) {
        this.id = id;
        this.clubId = clubId;
        this.actorUserId = actorUserId;
        this.action = action;
        this.entityType = entityType;
        this.entityId = entityId;
        this.data = data;
        this.createdAt = createdAt;
    }
}
