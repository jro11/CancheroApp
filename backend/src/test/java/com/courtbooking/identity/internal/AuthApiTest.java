package com.courtbooking.identity.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.identity.AuthenticatedUser;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.CurrentUser;
import com.courtbooking.identity.EmailVerified;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.Ids;
import com.courtbooking.testing.IntegrationTest;
import jakarta.servlet.http.Cookie;
import java.time.Duration;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

@Import(AuthApiTest.EventRecorderConfig.class)
class AuthApiTest extends IntegrationTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private AuthRateLimiter rateLimiter;

    @Autowired
    private CurrentUser currentUser;

    @Autowired
    private JsonMapper json;

    @Autowired
    private EventRecorder recordedEvents;

    @BeforeEach
    void clearRateLimiterAndEvents() {
        rateLimiter.clear();
        recordedEvents.clear();
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class EventRecorderConfig {

        @Bean
        EventRecorder eventRecorder() {
            return new EventRecorder();
        }
    }

    static class EventRecorder {

        private final List<EmailVerified> verified = new ArrayList<>();

        @EventListener
        void onEmailVerified(EmailVerified event) {
            verified.add(event);
        }

        List<EmailVerified> verified() {
            return List.copyOf(verified);
        }

        void clear() {
            verified.clear();
        }
    }

    @Test
    void ac_01_01_registeringAuthenticatesTheSessionAndEnqueuesVerificationEmail() throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "Ana.Perez@Example.COM",
                                  "password": "strong-password-123",
                                  "fullName": " Ana Pérez ",
                                  "phone": " +54 351 555 0199 ",
                                  "locale": "es"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.email").value("ana.perez@example.com"))
                .andExpect(jsonPath("$.user.fullName").value("Ana Pérez"))
                .andExpect(jsonPath("$.user.phone").value("+54 351 555 0199"))
                .andExpect(jsonPath("$.user.locale").value("es"))
                .andExpect(jsonPath("$.user.emailVerified").value(false))
                .andExpect(jsonPath("$.memberships").isEmpty())
                .andExpect(jsonPath("$.demo").value(false))
                .andReturn();

        UUID userId = UUID.fromString(json.readTree(result.getResponse().getContentAsString())
                .path("user").path("id").asString());
        Cookie session = sessionCookie(result);

        mvc.perform(get("/api/v1/auth/session").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.id").value(userId.toString()));

        Map<String, Object> outboxRow = jdbc.sql("""
                        SELECT type, recipient, locale, dedupe_key, status,
                               payload ->> 'token' AS token,
                               payload ->> 'url' AS url,
                               payload ->> 'fullName' AS full_name
                        FROM outbox_message
                        """)
                .query()
                .singleRow();
        String rawToken = (String) outboxRow.get("token");
        assertThat(outboxRow)
                .containsEntry("type", "verify-email")
                .containsEntry("recipient", "ana.perez@example.com")
                .containsEntry("locale", "es")
                .containsEntry("status", "PENDING")
                .containsEntry("full_name", "Ana Pérez");
        assertThat((String) outboxRow.get("dedupe_key")).startsWith("verify-email:");
        assertThat((String) outboxRow.get("url"))
                .isEqualTo("http://localhost:4200/verificar-email?token=" + rawToken);

        String storedHash = jdbc.sql("SELECT token_hash FROM user_token WHERE user_id = :id")
                .param("id", userId)
                .query(String.class)
                .single();
        assertThat(storedHash).isNotEqualTo(rawToken).isEqualTo(UserTokens.sha256Hex(rawToken));
    }

    @Test
    void ac_01_02_registeringWithAnExistingEmailInOtherCaseReturnsEmailAlreadyRegistered() throws Exception {
        register("player@example.com", "strong-password-123");

        mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "PLAYER@Example.COM",
                                  "password": "another-password-123",
                                  "fullName": "Duplicate Player",
                                  "locale": "es"
                                }
                                """))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));

        assertThat(count("app_user")).isOne();
    }

    @Test
    void ac_01_03_wrongPasswordAndUnknownEmailReturnTheSameInvalidCredentialsResponse() throws Exception {
        register("known@example.com", "correct-password-123");

        MvcResult wrongPassword = mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "known@example.com", "password": "wrong-password-123"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andReturn();

        MvcResult unknownEmail = mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "unknown@example.com", "password": "wrong-password-123"}
                                """))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"))
                .andReturn();

        JsonNode wrongBody = json.readTree(wrongPassword.getResponse().getContentAsString());
        JsonNode unknownBody = json.readTree(unknownEmail.getResponse().getContentAsString());
        assertThat(wrongPassword.getResponse().getContentType())
                .isEqualTo(unknownEmail.getResponse().getContentType());
        assertThat(wrongBody.path("code").asString()).isEqualTo(unknownBody.path("code").asString());
        assertThat(wrongBody.path("title").asString()).isEqualTo(unknownBody.path("title").asString());
        assertThat(wrongBody.path("status").asInt()).isEqualTo(unknownBody.path("status").asInt());
        assertThat(wrongBody.path("type").asString()).isEqualTo(unknownBody.path("type").asString());
    }

    @Test
    void ac_01_05_usedExpiredAndWrongPurposeTokensReturnTokenInvalid() throws Exception {
        register("verify@example.com", "strong-password-123");
        String firstVerifyToken = latestOutboxToken("verify-email");

        // Wrong purpose: verification token cannot reset a password.
        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "new-password-1234"}
                                """.formatted(firstVerifyToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        // Verify email succeeds once and publishes EmailVerified.
        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(firstVerifyToken)))
                .andExpect(status().isNoContent());

        assertThat(recordedEvents.verified()).singleElement().satisfies(event ->
                assertThat(event.email()).isEqualTo("verify@example.com"));

        // Reusing a used verification token fails.
        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(firstVerifyToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        // Expired verification token (48h TTL).
        register("expired-verify@example.com", "strong-password-123");
        String expiredVerifyToken = latestOutboxToken("verify-email");
        clock.advance(Duration.ofHours(48));

        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(expiredVerifyToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        // Password reset token: expired after 1h, and single-use when valid.
        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "verify@example.com"}
                                """))
                .andExpect(status().isNoContent());
        String expiredResetToken = latestOutboxToken("reset-password");
        clock.advance(Duration.ofHours(1));

        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "brand-new-password"}
                                """.formatted(expiredResetToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "verify@example.com"}
                                """))
                .andExpect(status().isNoContent());
        String validResetToken = latestOutboxToken("reset-password");

        // Wrong purpose: reset token cannot verify an email.
        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(validResetToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "brand-new-password"}
                                """.formatted(validResetToken)))
                .andExpect(status().isNoContent());

        // Reusing a used reset token fails.
        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "another-new-password"}
                                """.formatted(validResetToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));
    }

    @Test
    void ac_01_10_tenFailedLoginsRateLimitEvenWithTheRightPassword() throws Exception {
        register("locked@example.com", "the-right-password");

        for (int i = 0; i < 10; i++) {
            mvc.perform(post("/api/v1/auth/login")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "locked@example.com", "password": "wrong-password"}
                                    """))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        }

        // 11th attempt with the RIGHT password is still rate limited.
        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "LOCKED@example.com", "password": "the-right-password"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        // After 15 minutes the window refills and login succeeds.
        clock.advance(Duration.ofMinutes(15));
        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "locked@example.com", "password": "the-right-password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true));
    }

    @Test
    void failedLoginLimitPerIpUsesRemoteAddrAndIgnoresXForwardedFor() throws Exception {
        register("ok@example.com", "the-right-password");

        for (int i = 0; i < 30; i++) {
            int attempt = i;
            mvc.perform(post("/api/v1/auth/login")
                            .with(csrf())
                            .with(req -> {
                                req.setRemoteAddr("198.51.100.10");
                                return req;
                            })
                            .header("X-Forwarded-For", "203.0.113." + (attempt + 1))
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "other-%d@example.com", "password": "wrong-password"}
                                    """.formatted(i)))
                    .andExpect(status().isUnauthorized());
        }

        // Same remoteAddr is blocked even with a valid user and spoofed X-Forwarded-For.
        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.10");
                            return req;
                        })
                        .header("X-Forwarded-For", "203.0.113.250")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "ok@example.com", "password": "the-right-password"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        // Different remoteAddr is unaffected, even after repeated RATE_LIMITED rejections on the blocked IP.
        for (int i = 0; i < 12; i++) {
            mvc.perform(post("/api/v1/auth/login")
                            .with(csrf())
                            .with(req -> {
                                req.setRemoteAddr("198.51.100.10");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "ok@example.com", "password": "wrong-password"}
                                    """))
                    .andExpect(status().isTooManyRequests())
                    .andExpect(jsonPath("$.code").value("RATE_LIMITED"));
        }

        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.11");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "ok@example.com", "password": "the-right-password"}
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void elevenRightLoginsInARowAllSucceed() throws Exception {
        register("steady@example.com", "the-right-password");

        for (int i = 0; i < 11; i++) {
            mvc.perform(post("/api/v1/auth/login")
                            .with(csrf())
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "steady@example.com", "password": "the-right-password"}
                                    """))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.authenticated").value(true));
        }
    }

    @Test
    void passwordsOver72Utf8BytesAreValidatedInRegisterAndResetAndRejectedInLogin() throws Exception {
        String eightyBytePassword = "ñ".repeat(40);
        assertThat(eightyBytePassword.length()).isEqualTo(40);

        // Register rejects >72 UTF-8 bytes with VALIDATION_FAILED and persists nothing.
        mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "utf8@example.com",
                                  "password": "%s",
                                  "fullName": "UTF8 User",
                                  "locale": "es"
                                }
                                """.formatted(eightyBytePassword)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
        assertThat(count("app_user")).isZero();
        assertThat(count("outbox_message")).isZero();

        // Register cleanly, then test login and reset-password with an 80-byte password.
        register("utf8@example.com", "valid-password-123");

        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "utf8@example.com", "password": "%s"}
                                """.formatted(eightyBytePassword)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));

        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "utf8@example.com"}
                                """))
                .andExpect(status().isNoContent());
        String resetToken = latestOutboxToken("reset-password");

        // Reset rejects >72 UTF-8 bytes with VALIDATION_FAILED and keeps the token usable.
        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "%s"}
                                """.formatted(resetToken, eightyBytePassword)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));

        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "brand-new-password-123"}
                                """.formatted(resetToken)))
                .andExpect(status().isNoContent());

        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "utf8@example.com", "password": "brand-new-password-123"}
                                """))
                .andExpect(status().isOk());
    }

    @Test
    void registerDoesNotReportDatabaseErrorsAsEmailAlreadyRegistered() throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "nul-name@example.com",
                                  "password": "valid-password-123",
                                  "fullName": "Ana\\u0000Perez",
                                  "locale": "es"
                                }
                                """))
                .andExpect(status().is5xxServerError())
                .andExpect(jsonPath("$.code").value("INTERNAL_ERROR"));
        assertThat(count("app_user")).isZero();
    }

    @Test
    void registrationAndForgotPasswordLimitsEnforceFivePerIpPerHour() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/v1/auth/register")
                            .with(csrf())
                            .with(req -> {
                                req.setRemoteAddr("198.51.100.20");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {
                                      "email": "user-%d@example.com",
                                      "password": "strong-password-123",
                                      "fullName": "User %d",
                                      "locale": "es"
                                    }
                                    """.formatted(i, i)))
                    .andExpect(status().isCreated());
        }

        mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.20");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "user-5@example.com",
                                  "password": "strong-password-123",
                                  "fullName": "User 5",
                                  "locale": "es"
                                }
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/v1/auth/forgot-password")
                            .with(csrf())
                            .with(req -> {
                                req.setRemoteAddr("198.51.100.21");
                                return req;
                            })
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("""
                                    {"email": "nobody@example.com"}
                                    """))
                    .andExpect(status().isNoContent());
        }

        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .with(req -> {
                            req.setRemoteAddr("198.51.100.21");
                            return req;
                        })
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "nobody@example.com"}
                                """))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        // Unknown email never enqueues a password reset message.
        long resetMessages = jdbc.sql("SELECT count(*) FROM outbox_message WHERE type = 'reset-password'")
                .query(Long.class).single();
        assertThat(resetMessages).isZero();
    }

    @Test
    void resendingOrReRequestingInvalidatesEarlierTokensOfTheSamePurpose() throws Exception {
        Cookie session = register("resend@example.com", "strong-password-123");
        String firstToken = latestOutboxToken("verify-email");

        mvc.perform(post("/api/v1/auth/resend-verification")
                        .cookie(session)
                        .with(csrf()))
                .andExpect(status().isNoContent());
        String secondToken = latestOutboxToken("verify-email");
        assertThat(secondToken).isNotEqualTo(firstToken);

        // First token was invalidated by resend.
        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(firstToken)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        // Second token succeeds.
        mvc.perform(post("/api/v1/auth/verify-email")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s"}
                                """.formatted(secondToken)))
                .andExpect(status().isNoContent());

        // Resend when already verified is a 204 no-op.
        long messagesBefore = count("outbox_message");
        mvc.perform(post("/api/v1/auth/resend-verification")
                        .cookie(session)
                        .with(csrf()))
                .andExpect(status().isNoContent());
        assertThat(count("outbox_message")).isEqualTo(messagesBefore);

        // Two forgot-password calls: only the latest reset token works.
        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "resend@example.com"}
                                """))
                .andExpect(status().isNoContent());
        String firstReset = latestOutboxToken("reset-password");

        mvc.perform(post("/api/v1/auth/forgot-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "resend@example.com"}
                                """))
                .andExpect(status().isNoContent());
        String secondReset = latestOutboxToken("reset-password");

        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "new-valid-password"}
                                """.formatted(firstReset)))
                .andExpect(status().isUnprocessableContent())
                .andExpect(jsonPath("$.code").value("TOKEN_INVALID"));

        mvc.perform(post("/api/v1/auth/reset-password")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"token": "%s", "password": "new-valid-password"}
                                """.formatted(secondReset)))
                .andExpect(status().isNoContent());
    }

    @Test
    void resendVerificationIsRateLimitedAfterFiveRequestsPerHour() throws Exception {
        Cookie session = register("spam@example.com", "strong-password-123");

        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/v1/auth/resend-verification")
                            .cookie(session)
                            .with(csrf()))
                    .andExpect(status().isNoContent());
        }

        mvc.perform(post("/api/v1/auth/resend-verification")
                        .cookie(session)
                        .with(csrf()))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMITED"));

        clock.advance(Duration.ofHours(1));
        mvc.perform(post("/api/v1/auth/resend-verification")
                        .cookie(session)
                        .with(csrf()))
                .andExpect(status().isNoContent());
    }

    @Test
    void seededPlainBcryptHashCanLogIn() throws Exception {
        UUID seededId = Ids.next();
        String plainBcryptHash = new BCryptPasswordEncoder().encode("demo-password");
        assertThat(plainBcryptHash).doesNotStartWith("{");

        jdbc.sql("""
                        INSERT INTO app_user (id, email, password_hash, full_name, locale, email_verified_at, created_at)
                        VALUES (:id, 'player@example.com', :hash, 'Pablo Player', 'es', :now, :now)
                        """)
                .param("id", seededId)
                .param("hash", plainBcryptHash)
                .param("now", OffsetDateTime.ofInstant(clock.instant(), ZoneOffset.UTC))
                .update();

        mvc.perform(post("/api/v1/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email": "player@example.com", "password": "demo-password"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.user.id").value(seededId.toString()))
                .andExpect(jsonPath("$.user.emailVerified").value(true));
    }

    @Test
    void sessionListsMembershipsAndCurrentUserReflectsSignedInAccount() throws Exception {
        Cookie session = register("owner@example.com", "strong-password-123");
        UUID userId = jdbc.sql("SELECT id FROM app_user WHERE email = 'owner@example.com'")
                .query(UUID.class).single();

        UUID clubB = data.club().slug("club-norte").name("Club Norte").insert();
        UUID clubA = data.club().slug("club-demo").name("Club Demo").insert();
        data.member(clubB, userId, ClubRole.STAFF);
        data.member(clubA, userId, ClubRole.OWNER);

        mvc.perform(get("/api/v1/auth/session").cookie(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.authenticated").value(true))
                .andExpect(jsonPath("$.memberships[*].clubSlug").value(contains("club-demo", "club-norte")))
                .andExpect(jsonPath("$.memberships[*].role").value(contains("OWNER", "STAFF")));

        // CurrentUser for guest vs signed-in user.
        assertThat(currentUser.find()).isEmpty();
        assertThat(catchThrowableOfType(ApiException.class, currentUser::require).code())
                .isEqualTo(ErrorCode.UNAUTHENTICATED);

        signIn(userId);
        AuthenticatedUser found = currentUser.require();
        assertThat(found.id()).isEqualTo(userId);
        assertThat(found.email()).isEqualTo("owner@example.com");
        assertThat(found.emailVerified()).isFalse();
        assertThat(found.locale().getLanguage()).isEqualTo("es");
    }

    @Test
    void updateProfileUpdatesProvidedFieldsAndPreservesOmittedOnes() throws Exception {
        Cookie session = register("profile@example.com", "strong-password-123");

        mvc.perform(patch("/api/v1/me")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName": "  María Gómez  ", "phone": "+54 351 111 2222"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("María Gómez"))
                .andExpect(jsonPath("$.phone").value("+54 351 111 2222"))
                .andExpect(jsonPath("$.locale").value("es"));

        // Partial update keeps fullName and phone intact.
        mvc.perform(patch("/api/v1/me")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"locale": "en"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("María Gómez"))
                .andExpect(jsonPath("$.phone").value("+54 351 111 2222"))
                .andExpect(jsonPath("$.locale").value("en"));

        // Blank phone clears it to null.
        mvc.perform(patch("/api/v1/me")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"phone": ""}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.phone").value(nullValue()));

        // Whitespace-only fullName is rejected.
        mvc.perform(patch("/api/v1/me")
                        .cookie(session)
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"fullName": "   "}
                                """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_FAILED"));
    }

    private Cookie register(String email, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "%s",
                                  "password": "%s",
                                  "fullName": "Test User",
                                  "locale": "es"
                                }
                                """.formatted(email, password)))
                .andExpect(status().isCreated())
                .andReturn();
        return sessionCookie(result);
    }

    private static Cookie sessionCookie(MvcResult result) {
        String setCookie = result.getResponse().getHeaders("Set-Cookie").stream()
                .filter(header -> header.startsWith("SESSION="))
                .findFirst()
                .orElseThrow(() -> new AssertionError("Missing SESSION Set-Cookie header"));
        String value = setCookie.substring("SESSION=".length(), setCookie.indexOf(';'));
        return new Cookie("SESSION", value);
    }

    private String latestOutboxToken(String type) {
        return jdbc.sql("""
                        SELECT payload ->> 'token'
                        FROM outbox_message
                        WHERE type = :type
                        ORDER BY id DESC
                        LIMIT 1
                        """)
                .param("type", type)
                .query(String.class)
                .single();
    }
}
