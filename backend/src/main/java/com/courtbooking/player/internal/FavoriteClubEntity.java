package com.courtbooking.player.internal;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "favorite_club")
public class FavoriteClubEntity {

    @EmbeddedId
    private FavoriteClubId id;
    private Instant createdAt;

    protected FavoriteClubEntity() {
    }

    public FavoriteClubId getId() {
        return id;
    }
}
