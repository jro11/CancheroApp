package com.courtbooking.identity;

import java.util.Locale;
import java.util.UUID;

public record TeamMember(UUID userId, String email, String fullName, Locale locale, ClubRole role) {
}
