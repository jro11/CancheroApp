package com.courtbooking.club.internal;

import jakarta.persistence.Embeddable;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** The weekday is ISO: 1 is Monday. */
@Embeddable
public record OpeningHoursId(UUID clubId, @JdbcTypeCode(SqlTypes.SMALLINT) int weekday) {
}
