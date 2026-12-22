package com.courtbooking.club.internal;

import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Minutes from local midnight of the club; a closing time may pass midnight. */
@Entity
@Table(name = "opening_hours")
public class OpeningHoursEntity {

    @EmbeddedId
    private OpeningHoursId id;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int opensMinute;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int closesMinute;

    protected OpeningHoursEntity() {
    }

    OpeningHoursEntity(UUID clubId, int weekday, int opensMinute, int closesMinute) {
        this.id = new OpeningHoursId(clubId, weekday);
        this.opensMinute = opensMinute;
        this.closesMinute = closesMinute;
    }

    public OpeningHoursId getId() {
        return id;
    }

    public int getOpensMinute() {
        return opensMinute;
    }

    public int getClosesMinute() {
        return closesMinute;
    }
}
