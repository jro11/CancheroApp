package com.courtbooking.booking.internal;

import com.courtbooking.api.model.BookingKind;
import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.booking.CancelledBy;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.jspecify.annotations.Nullable;

/** Everything that occupies a court: online and manual bookings, series and blocks. */
@Entity
@Table(name = "booking")
public class BookingEntity {

    @Id
    private UUID id;
    private String reference;
    private UUID clubId;
    private UUID courtId;
    private @Nullable UUID seriesId;
    private @Nullable UUID userId;
    @Enumerated(EnumType.STRING)
    private BookingKind kind;
    @Enumerated(EnumType.STRING)
    private BookingStatus status;
    private Instant startsAt;
    private Instant endsAt;
    private @Nullable String customerName;
    private @Nullable String customerEmail;
    private @Nullable String customerPhone;
    private Locale locale;
    private long priceCents;
    private long depositCents;
    private @Nullable Instant balancePaidAt;
    private @Nullable Instant holdExpiresAt;
    /** Fixed when an online booking is created; null for one the club made. */
    @Column(updatable = false)
    private @Nullable Instant refundableUntil;
    private @Nullable UUID idempotencyKey;
    private @Nullable String notes;
    private @Nullable Instant cancelledAt;
    @Enumerated(EnumType.STRING)
    private @Nullable CancelledBy cancelledBy;
    private Instant createdAt;
    private Instant updatedAt;
    @Version
    private int version;

    protected BookingEntity() {
    }

    public UUID getId() {
        return id;
    }
}
