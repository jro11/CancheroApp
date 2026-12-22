package com.courtbooking.club.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.shared.ApiException;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaClubDirectory implements ClubDirectory {

    private final ClubRepository clubs;
    private final CourtRepository courts;

    JpaClubDirectory(ClubRepository clubs, CourtRepository courts) {
        this.clubs = clubs;
        this.courts = courts;
    }

    @Override
    public ClubInfo bySlug(String slug) {
        return clubs.findBySlugAndActiveTrue(slug)
                .map(ClubEntity::toInfo)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    @Override
    public ClubInfo byId(UUID clubId) {
        return clubs.findById(clubId)
                .map(ClubEntity::toInfo)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    @Override
    public List<CourtInfo> courts(UUID clubId, boolean includeInactive) {
        List<CourtEntity> found = includeInactive
                ? courts.findByClubIdOrderByDisplayOrderAscNameAsc(clubId)
                : courts.findByClubIdAndActiveTrueOrderByDisplayOrderAscNameAsc(clubId);
        return found.stream().map(CourtEntity::toInfo).toList();
    }
}
