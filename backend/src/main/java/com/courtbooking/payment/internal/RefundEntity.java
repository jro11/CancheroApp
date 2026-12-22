package com.courtbooking.payment.internal;

import com.courtbooking.api.model.RefundStatus;
import com.courtbooking.payment.RefundReason;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "refund")
public class RefundEntity {

    @Id
    private UUID id;
    private UUID paymentId;
    private long amountCents;
    @Enumerated(EnumType.STRING)
    private RefundReason reason;
    @Enumerated(EnumType.STRING)
    private RefundStatus status;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int attempts;
    private Instant nextAttemptAt;
    private @Nullable String lastError;
    private Instant createdAt;
    private @Nullable Instant completedAt;

    protected RefundEntity() {
    }

    public UUID getId() {
        return id;
    }
}
