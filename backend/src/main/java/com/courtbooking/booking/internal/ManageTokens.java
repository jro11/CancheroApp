package com.courtbooking.booking.internal;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * The token that lets a guest manage a booking: {@code base64url(HMAC-SHA256(secret,
 * booking id))}. It is not stored, so it can always be calculated again.
 */
@Component
class ManageTokens {

    private static final String ALGORITHM = "HmacSHA256";

    private final SecretKeySpec key;
    private final String baseUrl;

    ManageTokens(BookingProperties properties) {
        this.key = new SecretKeySpec(properties.manageTokenSecret().getBytes(StandardCharsets.UTF_8), ALGORITHM);
        this.baseUrl = properties.baseUrl().replaceAll("/+$", "");
    }

    String of(UUID bookingId) {
        try {
            Mac mac = Mac.getInstance(ALGORITHM);
            mac.init(key);
            byte[] signature = mac.doFinal(bookingId.toString().getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(signature);
        } catch (GeneralSecurityException exception) {
            throw new IllegalStateException(ALGORITHM + " is not available", exception);
        }
    }

    /** Compares in constant time. */
    boolean matches(UUID bookingId, @Nullable String token) {
        return token != null && MessageDigest.isEqual(
                of(bookingId).getBytes(StandardCharsets.UTF_8), token.getBytes(StandardCharsets.UTF_8));
    }

    /** The token goes in the fragment, so it does not reach server logs. */
    String link(String reference, UUID bookingId) {
        return baseUrl + "/reserva/" + reference + "#" + of(bookingId);
    }
}
