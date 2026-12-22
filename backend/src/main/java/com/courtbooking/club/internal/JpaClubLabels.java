package com.courtbooking.club.internal;

import com.courtbooking.identity.ClubLabel;
import com.courtbooking.identity.ClubLabels;
import java.util.Collection;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaClubLabels implements ClubLabels {

    private final ClubRepository clubs;

    JpaClubLabels(ClubRepository clubs) {
        this.clubs = clubs;
    }

    @Override
    public Map<UUID, ClubLabel> of(Collection<UUID> clubIds) {
        return clubs.findAllById(clubIds).stream()
                .map(ClubEntity::toInfo)
                .collect(Collectors.toMap(info -> info.id(), info -> new ClubLabel(info.slug(), info.name())));
    }
}
