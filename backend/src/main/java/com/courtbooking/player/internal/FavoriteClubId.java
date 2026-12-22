package com.courtbooking.player.internal;

import jakarta.persistence.Embeddable;
import java.util.UUID;

@Embeddable
public record FavoriteClubId(UUID userId, UUID clubId) {
}
