package com.courtbooking.booking.internal.terms;

import com.courtbooking.booking.PlayerTerms;
import com.courtbooking.club.Policy;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

/**
 * The one place that says how far ahead a player may book and which deposit they pay.
 * Availability and booking creation both use it, so the price shown is the price charged.
 */
@Component
public class PlayerTermsCalculator {

    /** @param userId empty for a guest */
    public PlayerTerms of(Policy policy, Optional<UUID> userId) {
        int windowDays = userId.isPresent() ? policy.memberBookingWindowDays() : policy.guestBookingWindowDays();
        return new PlayerTerms(windowDays, policy.depositPercent());
    }
}
