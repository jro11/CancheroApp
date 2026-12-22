package com.courtbooking.club.internal;

import com.courtbooking.api.model.Sport;
import com.courtbooking.club.ClubInfo;
import java.util.List;
import org.jspecify.annotations.Nullable;

/** A club in the public list. The price is null when the club has no price yet. */
record ClubListing(ClubInfo club, List<Sport> sports, @Nullable Long fromPriceCents) {
}
