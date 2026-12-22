package com.courtbooking.identity.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.Ids;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.UUID;
import org.springframework.stereotype.Component;

/** Single-use random tokens stored only as SHA-256 hashes (spec 01). */
@Component
class UserTokens {

    private static final int TOKEN_BYTES = 32;
    private static final HexFormat HEX = HexFormat.of();

    private final SecureRandom random = new SecureRandom();
    private final UserTokenRepository tokens;
    private final Clock clock;

    UserTokens(UserTokenRepository tokens, Clock clock) {
        this.tokens = tokens;
        this.clock = clock;
    }

    IssuedToken issue(UUID userId, TokenPurpose purpose, Duration ttl) {
        Instant now = clock.instant();
        tokens.invalidateUnused(userId, purpose, now);

        byte[] rawBytes = new byte[TOKEN_BYTES];
        random.nextBytes(rawBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(rawBytes);

        UUID id = Ids.next();
        Instant expiresAt = now.plus(ttl);
        tokens.save(new UserTokenEntity(id, userId, purpose, sha256Hex(rawToken), expiresAt, now));
        return new IssuedToken(id, rawToken, expiresAt);
    }

    UUID consume(String rawToken, TokenPurpose purpose) {
        Instant now = clock.instant();
        UserTokenEntity token = tokens.findAndLock(sha256Hex(rawToken), purpose)
                .orElseThrow(() -> new ApiException(ErrorCode.TOKEN_INVALID));
        if (token.getUsedAt() != null || !token.getExpiresAt().isAfter(now)) {
            throw new ApiException(ErrorCode.TOKEN_INVALID);
        }
        token.markUsed(now);
        return token.getUserId();
    }

    static String sha256Hex(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HEX.formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("SHA-256 is unavailable", e);
        }
    }

    record IssuedToken(UUID id, String rawToken, Instant expiresAt) {
    }
}
