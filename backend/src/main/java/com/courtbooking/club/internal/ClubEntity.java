package com.courtbooking.club.internal;

import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.Policy;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.time.ZoneId;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.jspecify.annotations.Nullable;

@Entity
@Table(name = "club")
public class ClubEntity {

    @Id
    private UUID id;
    private String slug;
    private String name;
    private @Nullable String description;
    private String address;
    private String city;
    private @Nullable String phone;
    private ZoneId timezone;
    @JdbcTypeCode(SqlTypes.CHAR)
    private String currency;
    private boolean active;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int depositPercent;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int holdMinutes;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int cancellationDeadlineHours;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int guestBookingWindowDays;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int memberBookingWindowDays;
    private boolean loyaltyEnabled;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int loyaltyMinCompleted;
    @JdbcTypeCode(SqlTypes.SMALLINT)
    private int loyaltyDepositPercent;
    private @Nullable Instant demoExpiresAt;
    private Instant createdAt;

    protected ClubEntity() {
    }

    public UUID getId() {
        return id;
    }

    public @Nullable String getDescription() {
        return description;
    }

    public ZoneId getTimezone() {
        return timezone;
    }

    void update(String name, @Nullable String description, String address, String city, @Nullable String phone,
            Policy policy) {
        this.name = name;
        this.description = description;
        this.address = address;
        this.city = city;
        this.phone = phone;
        this.depositPercent = policy.depositPercent();
        this.holdMinutes = policy.holdMinutes();
        this.cancellationDeadlineHours = policy.cancellationDeadlineHours();
        this.guestBookingWindowDays = policy.guestBookingWindowDays();
        this.memberBookingWindowDays = policy.memberBookingWindowDays();
        this.loyaltyEnabled = policy.loyaltyEnabled();
        this.loyaltyMinCompleted = policy.loyaltyMinCompleted();
        this.loyaltyDepositPercent = policy.loyaltyDepositPercent();
    }

    ClubInfo toInfo() {
        Policy policy = new Policy(depositPercent, holdMinutes, cancellationDeadlineHours, guestBookingWindowDays,
                memberBookingWindowDays, loyaltyEnabled, loyaltyMinCompleted, loyaltyDepositPercent);
        return new ClubInfo(id, slug, name, address, city, phone, timezone, currency, policy, active);
    }
}
