package com.courtbooking.booking.internal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "booking_series")
public class BookingSeriesEntity {

    @Id
    private UUID id;
    private UUID clubId;
    private UUID courtId;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int weekday;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int startsMinute;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int endsMinute;
    private LocalDate startsOn;
    private LocalDate endsOn;
    private String customerName;
    private @Nullable String customerPhone;
    private @Nullable Instant cancelledAt;
    private Instant createdAt;

    protected BookingSeriesEntity() {
    }

    public UUID getId() {
        return id;
    }
}
