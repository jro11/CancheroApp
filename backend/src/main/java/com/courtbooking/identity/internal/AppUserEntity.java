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

    AppUserEntity(UUID id, String email, String passwordHash, String fullName, @Nullable String phone,
            Locale locale, Instant createdAt) {
        this.id = id;
        this.email = email;
        this.passwordHash = passwordHash;
        this.fullName = fullName;
        this.phone = phone;
        this.locale = locale;
        this.createdAt = createdAt;
    }

    public UUID getId() {
        return id;
    }

    public String getEmail() {
        return email;
    }

    String getPasswordHash() {
        return passwordHash;
    }

    public String getFullName() {
        return fullName;
    }

    @Nullable String getPhone() {
        return phone;
    }

    public Locale getLocale() {
        return locale;
    }

    @Nullable Instant getEmailVerifiedAt() {
        return emailVerifiedAt;
    }

    Instant getCreatedAt() {
        return createdAt;
    }

    void verifyEmail(Instant verifiedAt) {
        this.emailVerifiedAt = verifiedAt;
    }

    void changePassword(String newPasswordHash) {
        this.passwordHash = newPasswordHash;
    }

    void updateFullName(String newFullName) {
        this.fullName = newFullName;
    }

    void updatePhone(@Nullable String newPhone) {
        this.phone = newPhone;
    }

    void updateLocale(Locale newLocale) {
        this.locale = newLocale;
    }
}
