package com.courtbooking.club;

public record Policy(int depositPercent, int holdMinutes, int cancellationDeadlineHours,
                     int guestBookingWindowDays, int memberBookingWindowDays,
                     boolean loyaltyEnabled, int loyaltyMinCompleted, int loyaltyDepositPercent) {
}
