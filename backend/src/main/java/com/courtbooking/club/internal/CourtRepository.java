package com.courtbooking.club.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface CourtRepository extends JpaRepository<CourtEntity, UUID> {

    List<CourtEntity> findByClubIdOrderByDisplayOrderAscNameAsc(UUID clubId);

    List<CourtEntity> findByClubIdAndActiveTrueOrderByDisplayOrderAscNameAsc(UUID clubId);

    List<CourtEntity> findByClubIdInAndActiveTrue(Collection<UUID> clubIds);

    Optional<CourtEntity> findByIdAndClubId(UUID id, UUID clubId);

    boolean existsByIdAndClubId(UUID id, UUID clubId);

    boolean existsByClubIdAndName(UUID clubId, String name);

    boolean existsByClubIdAndNameAndIdNot(UUID clubId, String name, UUID id);

    long countByClubIdAndActiveTrue(UUID clubId);
}
