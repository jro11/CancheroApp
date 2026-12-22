package com.courtbooking.club.internal;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface PriceRuleRepository extends JpaRepository<PriceRuleEntity, UUID> {

    List<PriceRuleEntity> findByClubIdIn(Collection<UUID> clubIds);
}
