package com.courtbooking.club;

import java.util.List;
import java.util.UUID;

public interface ClubDirectory {

    /** Active clubs only, otherwise {@code NOT_FOUND}. */
    ClubInfo bySlug(String slug);

    /** Also an inactive club, or {@code NOT_FOUND}. */
    ClubInfo byId(UUID clubId);

    /** In display order. */
    List<CourtInfo> courts(UUID clubId, boolean includeInactive);
}
