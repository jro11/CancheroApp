package com.courtbooking.identity.internal;

import com.courtbooking.identity.AuthenticatedUser;
import com.courtbooking.identity.CurrentUser;
import java.util.Optional;
import org.springframework.stereotype.Component;

@Component
class UnimplementedCurrentUser implements CurrentUser {

    @Override
    public Optional<AuthenticatedUser> find() {
        throw new UnsupportedOperationException("CurrentUser.find is not implemented yet");
    }

    @Override
    public AuthenticatedUser require() {
        throw new UnsupportedOperationException("CurrentUser.require is not implemented yet");
    }
}
