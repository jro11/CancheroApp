package com.courtbooking.identity.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "user_token")
public class UserTokenEntity {

    @Id
    private UUID id;
    private UUID userId;
    @Enumerated(EnumType.STRING)
    private TokenPurpose purpose;
    private String tokenHash;
    private Instant expiresAt;
    private @Nullable Instant usedAt;
    private Instant createdAt;

    protected UserTokenEntity() {
    }

    UserTokenEntity(UUID id, UUID userId, TokenPurpose purpose, String tokenHash, Instant expiresAt,
            Instant createdAt) {
        this.id = id;
        this.userId = userId;
        this.purpose = purpose;
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    UUID getUserId() {
        return userId;
    }

    TokenPurpose getPurpose() {
        return purpose;
    }

    String getTokenHash() {
        return tokenHash;
    }

    Instant getExpiresAt() {
        return expiresAt;
    }

    @Nullable Instant getUsedAt() {
        return usedAt;
    }

    void markUsed(Instant usedAt) {
        this.usedAt = usedAt;
    }
}
