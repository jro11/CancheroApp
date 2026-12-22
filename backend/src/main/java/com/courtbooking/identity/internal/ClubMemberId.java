package com.courtbooking.identity.internal;

import jakarta.persistence.Embeddable;
import java.util.UUID;

@Embeddable
public record ClubMemberId(UUID clubId, UUID userId) {
}
