package com.courtbooking.club.internal;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

interface ClubRepository extends JpaRepository<ClubEntity, UUID> {

    Optional<ClubEntity> findBySlugAndActiveTrue(String slug);

    /** The clubs anyone can find: active and not a demo. */
    List<ClubEntity> findByActiveTrueAndDemoExpiresAtIsNullOrderByNameAscSlugAsc();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT c FROM ClubEntity c WHERE c.id = :id")
    Optional<ClubEntity> lockById(UUID id);
}
