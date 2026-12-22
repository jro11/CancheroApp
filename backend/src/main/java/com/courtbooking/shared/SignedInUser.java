package com.courtbooking.shared;

import java.util.Optional;
import java.util.UUID;

/**
 * Who is making the current request. The name of the {@code Authentication} is the id
 * of the user. Empty for guests and for scheduled jobs.
 */
public interface SignedInUser {

    Optional<UUID> id();
}
