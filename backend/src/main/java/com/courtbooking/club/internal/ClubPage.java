package com.courtbooking.club.internal;

import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** Everything the public page of a club shows. */
record ClubPage(ClubInfo club, @Nullable String description, List<CourtInfo> courts,
        List<OpeningHoursEntity> openingHours) {
}
