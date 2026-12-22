package com.courtbooking.identity.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.shared.ApiException;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.TimeMeter;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

/** Rate limits for authentication operations (spec 01 rule 8). */
@Component
class AuthRateLimiter {

    private static final int LOGIN_EMAIL_LIMIT = 10;
    private static final int LOGIN_IP_LIMIT = 30;
    private static final Duration LOGIN_WINDOW = Duration.ofMinutes(15);

    private static final int REGISTER_IP_LIMIT = 5;
    private static final int RESET_IP_LIMIT = 5;
    private static final int RESEND_USER_LIMIT = 5;
    private static final Duration HOURLY_WINDOW = Duration.ofHours(1);

    private static final int MAX_ENTRIES_BEFORE_PRUNE = 10_000;

    private final TimeMeter timeMeter;
    private final ConcurrentHashMap<String, Bucket> loginByEmail = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Bucket> loginByIp = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Bucket> registerByIp = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Bucket> forgotPasswordByIp = new ConcurrentHashMap<>();
    private final ConcurrentHashMap<String, Bucket> resendVerificationByUser = new ConcurrentHashMap<>();

    AuthRateLimiter(Clock clock) {
        this.timeMeter = new ClockTimeMeter(clock);
    }

    void checkLoginAllowed(String normalizedEmail, String ip) {
        if (isExhausted(loginByEmail.get(normalizedEmail)) || isExhausted(loginByIp.get(ip))) {
            throw new ApiException(ErrorCode.RATE_LIMITED);
        }
    }

    void recordFailedLogin(String normalizedEmail, String ip) {
        bucket(loginByEmail, normalizedEmail, LOGIN_EMAIL_LIMIT, LOGIN_WINDOW).tryConsume(1);
        bucket(loginByIp, ip, LOGIN_IP_LIMIT, LOGIN_WINDOW).tryConsume(1);
    }

    void consumeRegistration(String ip) {
        if (!bucket(registerByIp, ip, REGISTER_IP_LIMIT, HOURLY_WINDOW).tryConsume(1)) {
            throw new ApiException(ErrorCode.RATE_LIMITED);
        }
    }

    void consumePasswordResetRequest(String ip) {
        if (!bucket(forgotPasswordByIp, ip, RESET_IP_LIMIT, HOURLY_WINDOW).tryConsume(1)) {
            throw new ApiException(ErrorCode.RATE_LIMITED);
        }
    }

    void consumeResendVerification(UUID userId) {
        if (!bucket(resendVerificationByUser, userId.toString(), RESEND_USER_LIMIT, HOURLY_WINDOW).tryConsume(1)) {
            throw new ApiException(ErrorCode.RATE_LIMITED);
        }
    }

    /** Clears in-memory buckets between integration tests. */
    void clear() {
        loginByEmail.clear();
        loginByIp.clear();
        registerByIp.clear();
        forgotPasswordByIp.clear();
        resendVerificationByUser.clear();
    }

    private static boolean isExhausted(Bucket bucket) {
        return bucket != null && bucket.getAvailableTokens() <= 0;
    }

    private Bucket bucket(ConcurrentHashMap<String, Bucket> map, String key, long capacity, Duration window) {
        if (map.size() >= MAX_ENTRIES_BEFORE_PRUNE && !map.containsKey(key)) {
            map.entrySet().removeIf(entry -> entry.getValue().getAvailableTokens() >= capacity);
        }
        return map.computeIfAbsent(key, ignored -> Bucket.builder()
                .withCustomTimePrecision(timeMeter)
                .addLimit(limit -> limit.capacity(capacity).refillIntervally(capacity, window))
                .build());
    }

    private static final class ClockTimeMeter implements TimeMeter {

        private final Clock clock;

        ClockTimeMeter(Clock clock) {
            this.clock = clock;
        }

        @Override
        public long currentTimeNanos() {
            Instant now = clock.instant();
            return now.getEpochSecond() * 1_000_000_000L + now.getNano();
        }

        @Override
        public boolean isWallClockBased() {
            return false;
        }
    }
}
