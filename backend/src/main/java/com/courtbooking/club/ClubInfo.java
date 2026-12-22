package com.courtbooking.club;

import java.time.ZoneId;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

public record ClubInfo(UUID id, String slug, String name, String address, String city, @Nullable String phone,
                       ZoneId zone, String currency, Policy policy, boolean active) {
}
