package com.courtbooking.identity;

import java.util.UUID;

public record EmailVerified(UUID userId, String email) {
}
