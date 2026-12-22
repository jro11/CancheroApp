package com.courtbooking.identity.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.identity.AuthenticatedUser;
import com.courtbooking.identity.CurrentUser;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.SignedInUser;
import java.util.Optional;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
class JpaCurrentUser implements CurrentUser {

    private final SignedInUser signedInUser;
    private final AppUserRepository users;

    JpaCurrentUser(SignedInUser signedInUser, AppUserRepository users) {
        this.signedInUser = signedInUser;
        this.users = users;
    }

    @Override
    public Optional<AuthenticatedUser> find() {
        return signedInUser.id()
                .flatMap(users::findById)
                .map(user -> new AuthenticatedUser(
                        user.getId(),
                        user.getEmail(),
                        user.getEmailVerifiedAt() != null,
                        user.getLocale()));
    }

    @Override
    public AuthenticatedUser require() {
        return find().orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
    }
}
