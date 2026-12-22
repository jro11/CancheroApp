package com.courtbooking.identity;

import java.util.Optional;

public interface CurrentUser {

    Optional<AuthenticatedUser> find();

    /** The signed-in user, or {@code UNAUTHENTICATED}. */
    AuthenticatedUser require();
}
