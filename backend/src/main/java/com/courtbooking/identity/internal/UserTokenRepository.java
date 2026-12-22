package com.courtbooking.identity.internal;

import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface UserTokenRepository extends JpaRepository<UserTokenEntity, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select t from UserTokenEntity t where t.tokenHash = :tokenHash and t.purpose = :purpose")
    Optional<UserTokenEntity> findAndLock(String tokenHash, TokenPurpose purpose);

    @Modifying
    @Query("""
            update UserTokenEntity t
            set t.usedAt = :now
            where t.userId = :userId and t.purpose = :purpose and t.usedAt is null
            """)
    void invalidateUnused(UUID userId, TokenPurpose purpose, Instant now);
}
