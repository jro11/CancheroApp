package com.courtbooking.identity.internal;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface AppUserRepository extends JpaRepository<AppUserEntity, UUID> {

    Optional<AppUserEntity> findByEmail(String email);

    /** Returns 0 when the email is already registered. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO app_user (id, email, password_hash, full_name, phone, locale, created_at)
            VALUES (:id, :email, :passwordHash, :fullName, :phone, :locale, :createdAt)
            ON CONFLICT (email) DO NOTHING
            """)
    int insertIfAbsent(UUID id, String email, String passwordHash, String fullName,
            @Nullable String phone, String locale, Instant createdAt);
}
