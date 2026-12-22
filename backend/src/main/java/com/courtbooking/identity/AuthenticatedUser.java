package com.courtbooking.identity;

import java.util.Locale;
import java.util.UUID;

public record AuthenticatedUser(UUID id, String email, boolean emailVerified, Locale locale) {
}
