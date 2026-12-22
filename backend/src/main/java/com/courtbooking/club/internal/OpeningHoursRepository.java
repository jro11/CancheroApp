package com.courtbooking.club.internal;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

interface OpeningHoursRepository extends JpaRepository<OpeningHoursEntity, OpeningHoursId> {

    List<OpeningHoursEntity> findByIdClubIdOrderByIdWeekday(UUID clubId);

    Optional<OpeningHoursEntity> findByIdClubIdAndIdWeekday(UUID clubId, int weekday);

    void deleteByIdClubId(UUID clubId);
}
