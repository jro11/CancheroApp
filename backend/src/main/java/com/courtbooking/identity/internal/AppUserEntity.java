package com.courtbooking.identity.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "app_user")
public class AppUserEntity {

    @Id
    private UUID id;
    private String email;
    private String passwordHash;
    private String fullName;
    private @Nullable String phone;
    private Locale locale;
    private @Nullable Instant emailVerifiedAt;
    private Instant createdAt;

    protected AppUserEntity() {
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public Locale getLocale() {
        return locale;
    }
}
