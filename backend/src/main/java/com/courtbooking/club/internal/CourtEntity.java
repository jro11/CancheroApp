package com.courtbooking.club.internal;

import com.courtbooking.api.model.Sport;
import com.courtbooking.club.CourtInfo;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "court")
public class CourtEntity {

    @Id
    private UUID id;
    private UUID clubId;
    private String name;
    @Enumerated(EnumType.STRING)
    private Sport sport;
    private boolean indoor;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int slotMinutes;
    private boolean active;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int displayOrder;

    protected CourtEntity() {
    }

    CourtEntity(UUID id, UUID clubId, String name, Sport sport, boolean indoor, int slotMinutes, boolean active,
            int displayOrder) {
        this.id = id;
        this.clubId = clubId;
        this.name = name;
        this.sport = sport;
        this.indoor = indoor;
        this.slotMinutes = slotMinutes;
        this.active = active;
        this.displayOrder = displayOrder;
    }

    void update(String name, Sport sport, boolean indoor, int slotMinutes, boolean active, int displayOrder) {
        this.name = name;
        this.sport = sport;
        this.indoor = indoor;
        this.slotMinutes = slotMinutes;
        this.active = active;
        this.displayOrder = displayOrder;
    }

    public UUID getId() {
        return id;
    }

    public UUID getClubId() {
        return clubId;
    }

    public Sport getSport() {
        return sport;
    }

    public int getSlotMinutes() {
        return slotMinutes;
    }

    public boolean isActive() {
        return active;
    }

    CourtInfo toInfo() {
        return new CourtInfo(id, clubId, name, sport, indoor, slotMinutes, active, displayOrder);
    }
}
