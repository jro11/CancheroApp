package com.courtbooking.payment.internal;

import com.courtbooking.api.model.PaymentStatus;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "payment")
public class PaymentEntity {

    @Id
    private UUID id;
    private UUID bookingId;
    private UUID clubId;
    @Enumerated(EnumType.STRING)
    private PaymentProvider provider;
    private @Nullable String providerOrderId;
    @Enumerated(EnumType.STRING)
    private PaymentStatus status;
    private long amountCents;
    @JdbcTypeCode(SqlTypes.CHAR)
    private String currency;
    private @Nullable String checkoutUrl;
    private @Nullable Instant paidAt;
    private @Nullable Instant lastCheckedAt;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private int version;

    protected PaymentEntity() {
    }

    public UUID getId() {
        return id;
    }
}
