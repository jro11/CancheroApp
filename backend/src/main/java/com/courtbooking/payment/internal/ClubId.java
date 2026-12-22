package com.courtbooking.payment.internal;

import java.util.UUID;

/** The club a provider call is made for; it decides the credentials. */
public record ClubId(UUID value) {
}
