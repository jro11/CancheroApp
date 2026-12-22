package com.courtbooking.club.internal;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PriceRuleRepository extends JpaRepository<PriceRuleEntity, UUID> {

    List<PriceRuleEntity> findByClubIdIn(Collection<UUID> clubIds);

    List<PriceRuleEntity> findByClubIdOrderByPriorityDescIdAsc(UUID clubId);

    Optional<PriceRuleEntity> findByIdAndClubId(UUID id, UUID clubId);
}
