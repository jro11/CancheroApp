package com.courtbooking.identity.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.identity.ClubLabel;
import com.courtbooking.identity.ClubLabels;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.EmailVerified;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.Ids;
import com.courtbooking.shared.Outbox;
import com.courtbooking.shared.OutboxMessage;
import com.courtbooking.shared.SignedInUser;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;

@Service
class AuthService {

    private static final int MAX_BCRYPT_BYTES = 72;
    private static final Duration VERIFY_EMAIL_TTL = Duration.ofHours(48);
    private static final Duration RESET_PASSWORD_TTL = Duration.ofHours(1);
    private static final String VERIFY_EMAIL_TYPE = "verify-email";
    private static final String RESET_PASSWORD_TYPE = "reset-password";

    private final AppUserRepository users;
    private final ClubMemberRepository members;
    private final ClubLabels clubLabels;
    private final UserTokens userTokens;
    private final Outbox outbox;
    private final SignedInUser signedInUser;
    private final HttpSessionManager sessionManager;
    private final AuthRateLimiter rateLimiter;
    private final PasswordEncoder passwordEncoder;
    private final ApplicationEventPublisher events;
    private final TransactionTemplate transaction;
    private final Clock clock;
    private final IdentityProperties properties;
    private final String dummyPasswordHash;

    AuthService(AppUserRepository users, ClubMemberRepository members, ClubLabels clubLabels,
            UserTokens userTokens, Outbox outbox, SignedInUser signedInUser,
            HttpSessionManager sessionManager, AuthRateLimiter rateLimiter,
            PasswordEncoder passwordEncoder, ApplicationEventPublisher events,
            TransactionTemplate transaction, Clock clock, IdentityProperties properties) {
        this.users = users;
        this.members = members;
        this.clubLabels = clubLabels;
        this.userTokens = userTokens;
        this.outbox = outbox;
        this.signedInUser = signedInUser;
        this.sessionManager = sessionManager;
        this.rateLimiter = rateLimiter;
        this.passwordEncoder = passwordEncoder;
        this.events = events;
        this.transaction = transaction;
        this.clock = clock;
        this.properties = properties;
        // Precomputed once so unknown emails and wrong passwords execute the same BCrypt work.
        this.dummyPasswordHash = passwordEncoder.encode("timing-equalization-placeholder");
    }

    SessionSnapshot getSession() {
        return signedInUser.id()
                .flatMap(users::findById)
                .map(this::buildSession)
                .orElseGet(() -> new SessionSnapshot(false, null, List.of(), properties.isDemoEnabled()));
    }

    SessionSnapshot register(String email, String password, String fullName, @Nullable String phone, Locale locale) {
        requirePasswordFitsBcrypt(password);
        String cleanName = requireValidName(fullName);
        rateLimiter.consumeRegistration(sessionManager.clientIp());

        String normalizedEmail = normalizeEmail(email);
        @Nullable String cleanPhone = normalizePhone(phone);
        String passwordHash = passwordEncoder.encode(password);

        UserSnapshot created = transaction.execute(status -> {
            UUID id = Ids.next();
            Instant now = clock.instant();
            if (users.insertIfAbsent(id, normalizedEmail, passwordHash, cleanName, cleanPhone,
                    locale.getLanguage(), now) == 0) {
                throw new ApiException(ErrorCode.EMAIL_ALREADY_REGISTERED);
            }
            issueAndEnqueueEmailVerification(id, normalizedEmail, cleanName, locale);
            return new UserSnapshot(id, normalizedEmail, cleanName, cleanPhone, locale, false);
        });

        sessionManager.signIn(created.id());
        return new SessionSnapshot(true, created, List.of(), properties.isDemoEnabled());
    }

    SessionSnapshot login(String email, String password) {
        String normalizedEmail = normalizeEmail(email);
        String ip = sessionManager.clientIp();
        rateLimiter.acquireLoginAttempt(normalizedEmail, ip);

        Optional<AppUserEntity> candidate = users.findByEmail(normalizedEmail);
        boolean passwordMatches;
        if (passwordFitsBcrypt(password)) {
            String hash = candidate.map(AppUserEntity::getPasswordHash).orElse(dummyPasswordHash);
            passwordMatches = passwordEncoder.matches(password, hash);
        } else {
            // BCrypt rejects >72 UTF-8 bytes; run dummy verification for timing parity.
            passwordEncoder.matches("timing-equalization-overlong", dummyPasswordHash);
            passwordMatches = false;
        }

        if (candidate.isEmpty() || !passwordMatches) {
            throw new ApiException(ErrorCode.INVALID_CREDENTIALS);
        }

        rateLimiter.refundLoginAttempt(normalizedEmail, ip);
        AppUserEntity user = candidate.get();
        sessionManager.signIn(user.getId());
        return buildSession(user);
    }

    void logout() {
        sessionManager.signOut();
    }

    void verifyEmail(String rawToken) {
        transaction.executeWithoutResult(status -> {
            UUID userId = userTokens.consume(rawToken, TokenPurpose.VERIFY_EMAIL);
            AppUserEntity user = users.findById(userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID));
            if (user.getEmailVerifiedAt() == null) {
                user.verifyEmail(clock.instant());
                events.publishEvent(new EmailVerified(user.getId(), user.getEmail()));
            }
        });
    }

    void resendVerification() {
        UUID userId = signedInUser.id().orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        rateLimiter.consumeResendVerification(userId);

        transaction.executeWithoutResult(status -> {
            AppUserEntity user = users.findById(userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
            if (user.getEmailVerifiedAt() != null) {
                return;
            }
            issueAndEnqueueEmailVerification(user);
        });
    }

    void forgotPassword(String email) {
        rateLimiter.consumePasswordResetRequest(sessionManager.clientIp());
        String normalizedEmail = normalizeEmail(email);

        transaction.executeWithoutResult(status ->
                users.findByEmail(normalizedEmail).ifPresent(this::issueAndEnqueuePasswordReset));
    }

    void resetPassword(String rawToken, String newPassword) {
        requirePasswordFitsBcrypt(newPassword);
        String encodedPassword = passwordEncoder.encode(newPassword);

        UUID userId = transaction.execute(status -> {
            UUID id = userTokens.consume(rawToken, TokenPurpose.RESET_PASSWORD);
            AppUserEntity user = users.findById(id)
                    .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID));
            user.changePassword(encodedPassword);
            return id;
        });

        sessionManager.revokeAllSessions(userId);
    }

    UserSnapshot updateProfile(@Nullable String fullName, @Nullable String phone, @Nullable Locale locale) {
        UUID userId = signedInUser.id().orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        return transaction.execute(status -> {
            AppUserEntity user = users.findById(userId)
                    .orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
            if (fullName != null) {
                user.updateFullName(requireValidName(fullName));
            }
            if (phone != null) {
                user.updatePhone(normalizePhone(phone));
            }
            if (locale != null) {
                user.updateLocale(locale);
            }
            return UserSnapshot.from(user);
        });
    }

    private SessionSnapshot buildSession(AppUserEntity user) {
        List<ClubMemberEntity> userMemberships = members.findByIdUserId(user.getId());
        List<MembershipSnapshot> memberships;
        if (userMemberships.isEmpty()) {
            memberships = List.of();
        } else {
            List<UUID> clubIds = userMemberships.stream().map(m -> m.getId().clubId()).toList();
            Map<UUID, ClubLabel> labels = clubLabels.of(clubIds);
            memberships = userMemberships.stream()
                    .filter(m -> labels.containsKey(m.getId().clubId()))
                    .map(m -> {
                        ClubLabel label = labels.get(m.getId().clubId());
                        return new MembershipSnapshot(m.getId().clubId(), label.slug(), label.name(), m.getRole());
                    })
                    .sorted(Comparator.comparing(MembershipSnapshot::clubName)
                            .thenComparing(MembershipSnapshot::clubSlug))
                    .toList();
        }
        return new SessionSnapshot(true, UserSnapshot.from(user), memberships, properties.isDemoEnabled());
    }

    private void issueAndEnqueueEmailVerification(AppUserEntity user) {
        issueAndEnqueueEmailVerification(user.getId(), user.getEmail(), user.getFullName(), user.getLocale());
    }

    private void issueAndEnqueueEmailVerification(UUID userId, String email, String fullName, Locale locale) {
        UserTokens.IssuedToken token = userTokens.issue(userId, TokenPurpose.VERIFY_EMAIL, VERIFY_EMAIL_TTL);
        Instant now = clock.instant();
        String url = link("/verificar-email", token.rawToken());
        outbox.enqueue(new OutboxMessage(
                VERIFY_EMAIL_TYPE,
                email,
                locale,
                VERIFY_EMAIL_TYPE + ":" + token.id(),
                now,
                Map.of(
                        "tokenId", token.id().toString(),
                        "token", token.rawToken(),
                        "url", url,
                        "fullName", fullName,
                        "expiresAt", token.expiresAt().toString())));
    }

    private void issueAndEnqueuePasswordReset(AppUserEntity user) {
        UserTokens.IssuedToken token = userTokens.issue(user.getId(), TokenPurpose.RESET_PASSWORD, RESET_PASSWORD_TTL);
        Instant now = clock.instant();
        String url = link("/restablecer-clave", token.rawToken());
        outbox.enqueue(new OutboxMessage(
                RESET_PASSWORD_TYPE,
                user.getEmail(),
                user.getLocale(),
                RESET_PASSWORD_TYPE + ":" + token.id(),
                now,
                Map.of(
                        "tokenId", token.id().toString(),
                        "token", token.rawToken(),
                        "url", url,
                        "fullName", user.getFullName(),
                        "expiresAt", token.expiresAt().toString())));
    }

    private String link(String path, String rawToken) {
        String base = properties.baseUrl() == null ? "" : properties.baseUrl().replaceAll("/+$", "");
        return base + path + "?token=" + rawToken;
    }

    private static boolean passwordFitsBcrypt(String password) {
        return password.getBytes(StandardCharsets.UTF_8).length <= MAX_BCRYPT_BYTES;
    }

    private static void requirePasswordFitsBcrypt(String password) {
        if (!passwordFitsBcrypt(password)) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
    }

    private static String normalizeEmail(String email) {
        return email.strip().toLowerCase(Locale.ROOT);
    }

    private static String requireValidName(String fullName) {
        String clean = fullName.strip();
        if (clean.length() < 2) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        return clean;
    }

    private static @Nullable String normalizePhone(@Nullable String phone) {
        if (phone == null) {
            return null;
        }
        String clean = phone.strip();
        return clean.isEmpty() ? null : clean;
    }

    record UserSnapshot(UUID id, String email, String fullName, @Nullable String phone, Locale locale,
                        boolean emailVerified) {
        static UserSnapshot from(AppUserEntity user) {
            return new UserSnapshot(
                    user.getId(),
                    user.getEmail(),
                    user.getFullName(),
                    user.getPhone(),
                    user.getLocale(),
                    user.getEmailVerifiedAt() != null);
        }
    }

    record MembershipSnapshot(UUID clubId, String clubSlug, String clubName, ClubRole role) {
    }

    record SessionSnapshot(boolean authenticated, @Nullable UserSnapshot user,
                           List<MembershipSnapshot> memberships, boolean demo) {
    }
}
