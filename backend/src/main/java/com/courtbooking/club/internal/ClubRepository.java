package com.courtbooking.club.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface ClubRepository extends JpaRepository<ClubEntity, UUID> {

    Optional<ClubEntity> findBySlugAndActiveTrue(String slug);

    /** The clubs anyone can find: active and not a demo. */
    List<ClubEntity> findByActiveTrueAndDemoExpiresAtIsNullOrderByNameAscSlugAsc();
}
