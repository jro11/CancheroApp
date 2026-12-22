package com.courtbooking.club.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "price_rule")
public class PriceRuleEntity {

    @Id
    private UUID id;
    private UUID clubId;
    /** Null means every court of the club. */
    private @Nullable UUID courtId;
    private String name;
    @JdbcTypeCode(SqlTypes.ARRAY)
    private Short[] weekdays;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int startsMinute;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int endsMinute;
    private long priceCents;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int priority;

    protected PriceRuleEntity() {
    }

    PriceRuleEntity(UUID id, UUID clubId, @Nullable UUID courtId, String name, Short[] weekdays, int startsMinute,
            int endsMinute, long priceCents, int priority) {
        this.id = id;
        this.clubId = clubId;
        this.courtId = courtId;
        this.name = name;
        this.weekdays = weekdays;
        this.startsMinute = startsMinute;
        this.endsMinute = endsMinute;
        this.priceCents = priceCents;
        this.priority = priority;
    }

    void update(@Nullable UUID courtId, String name, Short[] weekdays, int startsMinute, int endsMinute,
            long priceCents, int priority) {
        this.courtId = courtId;
        this.name = name;
        this.weekdays = weekdays;
        this.startsMinute = startsMinute;
        this.endsMinute = endsMinute;
        this.priceCents = priceCents;
        this.priority = priority;
    }

    public UUID getId() {
        return id;
    }

    public UUID getClubId() {
        return clubId;
    }

    public @Nullable UUID getCourtId() {
        return courtId;
    }

    public String getName() {
        return name;
    }

    public Short[] getWeekdays() {
        return weekdays;
    }

    public int getStartsMinute() {
        return startsMinute;
    }

    public int getEndsMinute() {
        return endsMinute;
    }

    public long getPriceCents() {
        return priceCents;
    }

    public int getPriority() {
        return priority;
    }
}
