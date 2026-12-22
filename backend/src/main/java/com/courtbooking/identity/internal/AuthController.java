package com.courtbooking.identity.internal;

import com.courtbooking.api.AuthApi;
import com.courtbooking.api.model.ClubRole;
import com.courtbooking.api.model.EmailRequest;
import com.courtbooking.api.model.Locale;
import com.courtbooking.api.model.LoginRequest;
import com.courtbooking.api.model.Membership;
import com.courtbooking.api.model.RegisterRequest;
import com.courtbooking.api.model.ResetPasswordRequest;
import com.courtbooking.api.model.Session;
import com.courtbooking.api.model.TokenRequest;
import com.courtbooking.api.model.User;
import com.courtbooking.identity.internal.AuthService.MembershipSnapshot;
import com.courtbooking.identity.internal.AuthService.SessionSnapshot;
import com.courtbooking.identity.internal.AuthService.UserSnapshot;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** The operations of the {@code auth} tag. Maps and delegates; no business logic. */
@RestController
class AuthController implements AuthApi {

    private final AuthService auth;

    AuthController(AuthService auth) {
        this.auth = auth;
    }

    @Override
    public ResponseEntity<Session> getSession() {
        return ResponseEntity.ok(toSession(auth.getSession()));
    }

    @Override
    public ResponseEntity<Session> register(RegisterRequest request) {
        SessionSnapshot session = auth.register(
                request.getEmail(),
                request.getPassword(),
                request.getFullName(),
                request.getPhone(),
                java.util.Locale.forLanguageTag(request.getLocale().getValue()));
        return ResponseEntity.status(HttpStatus.CREATED).body(toSession(session));
    }

    @Override
    public ResponseEntity<Session> login(LoginRequest request) {
        return ResponseEntity.ok(toSession(auth.login(request.getEmail(), request.getPassword())));
    }

    @Override
    public ResponseEntity<Void> logout() {
        auth.logout();
        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<Void> verifyEmail(TokenRequest request) {
        auth.verifyEmail(request.getToken());
        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<Void> resendVerification() {
        auth.resendVerification();
        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<Void> forgotPassword(EmailRequest request) {
        auth.forgotPassword(request.getEmail());
        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<Void> resetPassword(ResetPasswordRequest request) {
        auth.resetPassword(request.getToken(), request.getPassword());
        return ResponseEntity.noContent().build();
    }

    static Session toSession(SessionSnapshot snapshot) {
        Session session = new Session(
                snapshot.authenticated(),
                snapshot.memberships().stream().map(AuthController::toMembership).toList(),
                snapshot.demo());
        if (snapshot.user() != null) {
            session.setUser(toUser(snapshot.user()));
        }
        return session;
    }

    static User toUser(UserSnapshot user) {
        return new User(
                user.id(),
                user.email(),
                user.fullName(),
                Locale.fromValue(user.locale().getLanguage()),
                user.emailVerified())
                .phone(user.phone());
    }

    private static Membership toMembership(MembershipSnapshot membership) {
        return new Membership(
                membership.clubId(),
                membership.clubSlug(),
                membership.clubName(),
                ClubRole.fromValue(membership.role().name()));
    }
}
