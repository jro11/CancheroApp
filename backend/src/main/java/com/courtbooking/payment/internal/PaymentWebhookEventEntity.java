package com.courtbooking.payment.internal;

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

/** Audit trail only. */
@Entity
@Table(name = "payment_webhook_event")
public class PaymentWebhookEventEntity {

    @Id
    private UUID id;
    @Enumerated(EnumType.STRING)
    private PaymentProvider provider;
    private @Nullable String providerOrderId;
    private @Nullable String action;
    /** The body as it arrived. */
    @JdbcTypeCode(SqlTypes.JSON)
    private String payload;
    private Instant receivedAt;
    private @Nullable Instant processedAt;
    private @Nullable String error;

    protected PaymentWebhookEventEntity() {
    }

    public UUID getId() {
        return id;
    }
}
