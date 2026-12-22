package com.courtbooking.player.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "slot_alert")
public class SlotAlertEntity {

    @Id
    private UUID id;
    private UUID userId;
    private UUID clubId;
    private UUID courtId;
    private Instant startsAt;
    private @Nullable Instant notifiedAt;
    private Instant createdAt;

    protected SlotAlertEntity() {
    }

    public UUID getId() {
        return id;
    }
}
