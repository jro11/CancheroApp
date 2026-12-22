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

    public UUID getId() {
        return id;
    }
}
