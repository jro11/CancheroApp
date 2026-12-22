package com.courtbooking.identity.internal;

import com.courtbooking.api.ProfileApi;
import com.courtbooking.api.model.UpdateProfileRequest;
import com.courtbooking.api.model.User;
import java.util.Locale;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** The operations of the {@code profile} tag. Maps and delegates; no business logic. */
@RestController
class ProfileController implements ProfileApi {

    private final AuthService auth;

    ProfileController(AuthService auth) {
        this.auth = auth;
    }

    @Override
    public ResponseEntity<User> updateProfile(UpdateProfileRequest request) {
        Locale locale = request.getLocale() == null ? null : Locale.forLanguageTag(request.getLocale().getValue());
        return ResponseEntity.ok(AuthController.toUser(
                auth.updateProfile(request.getFullName(), request.getPhone(), locale)));
    }
}
