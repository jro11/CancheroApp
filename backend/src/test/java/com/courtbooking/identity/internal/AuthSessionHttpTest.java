package com.courtbooking.identity.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.DobleParedApplication;
import com.courtbooking.testing.IntegrationTest;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.stream.Collectors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.StandardEnvironment;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Real HTTP server, real Spring Session JDBC rows, and real cookies. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class AuthSessionHttpTest extends IntegrationTest {

    @LocalServerPort
    private int port;

    @Autowired
    private AuthRateLimiter rateLimiter;

    @Autowired
    private JsonMapper json;

    private final HttpClient http = HttpClient.newHttpClient();

    @BeforeEach
    void clearRateLimiter() {
        rateLimiter.clear();
    }

    @Test
    void getSessionSetsCsrfCookieWithoutCreatingASessionAndLogoutInvalidatesSession() throws Exception {
        HttpResponse<String> guestSession = send(get(port, "/api/v1/auth/session"));

        assertThat(guestSession.statusCode()).isEqualTo(200);
        JsonNode guestBody = json.readTree(guestSession.body());
        assertThat(guestBody.path("authenticated").asBoolean()).isFalse();
        assertThat(guestBody.path("memberships")).isEmpty();
        assertThat(guestBody.path("demo").asBoolean()).isFalse();
        assertThat(allSetCookies(guestSession)).contains("XSRF-TOKEN=").doesNotContain("SESSION=");
        assertThat(count("spring_session")).isZero();

        String csrf = csrfToken(port);
        HttpResponse<String> register = send(postJson(port, "/api/v1/auth/register", csrf, null, """
                {
                  "email": "logout@example.com",
                  "password": "strong-password-123",
                  "fullName": "Logout User",
                  "locale": "es"
                }
                """));
        assertThat(register.statusCode()).isEqualTo(201);
        String sessionSetCookie = sessionSetCookie(register);
        assertThat(sessionSetCookie).contains("HttpOnly").contains("Secure").contains("SameSite=Lax");
        String sessionCookie = cookiePair(sessionSetCookie);

        // Logout ends the session.
        HttpResponse<String> logout = send(postEmpty(port, "/api/v1/auth/logout", csrf, sessionCookie));
        assertThat(logout.statusCode()).isEqualTo(204);
        assertThat(count("spring_session")).isZero();

        // Using the old cookie after logout returns a guest session.
        HttpResponse<String> afterLogout = send(get(port, "/api/v1/auth/session")
                .header("Cookie", sessionCookie));
        assertThat(afterLogout.statusCode()).isEqualTo(200);
        assertThat(json.readTree(afterLogout.body()).path("authenticated").asBoolean()).isFalse();

        // Logout as guest is also 204 and creates no session.
        assertThat(send(postEmpty(port, "/api/v1/auth/logout", csrf, null)).statusCode()).isEqualTo(204);
        assertThat(count("spring_session")).isZero();
    }

    @Test
    void loggingInChangesTheSessionIdToPreventSessionFixation() throws Exception {
        String csrf = csrfToken(port);
        HttpResponse<String> first = send(postJson(port, "/api/v1/auth/register", csrf, null, """
                {
                  "email": "first@example.com",
                  "password": "first-password-123",
                  "fullName": "First User",
                  "locale": "es"
                }
                """));
        assertThat(first.statusCode()).isEqualTo(201);
        String cookieBeforeLogin = cookiePair(sessionSetCookie(first));

        // Register a second user without sending the first session cookie.
        assertThat(send(postJson(port, "/api/v1/auth/register", csrf, null, """
                {
                  "email": "second@example.com",
                  "password": "second-password-123",
                  "fullName": "Second User",
                  "locale": "es"
                }
                """)).statusCode()).isEqualTo(201);

        // Log in as the second user while carrying the first user's session cookie.
        HttpResponse<String> login = send(postJson(port, "/api/v1/auth/login", csrf, cookieBeforeLogin, """
                {"email": "second@example.com", "password": "second-password-123"}
                """));
        assertThat(login.statusCode()).isEqualTo(200);
        String cookieAfterLogin = cookiePair(sessionSetCookie(login));
        assertThat(cookieAfterLogin).isNotEqualTo(cookieBeforeLogin);

        // The old session id is no longer valid.
        HttpResponse<String> oldSessionCheck = send(get(port, "/api/v1/auth/session")
                .header("Cookie", cookieBeforeLogin));
        assertThat(json.readTree(oldSessionCheck.body()).path("authenticated").asBoolean()).isFalse();

        // The new session id belongs to the second user.
        HttpResponse<String> newSessionCheck = send(get(port, "/api/v1/auth/session")
                .header("Cookie", cookieAfterLogin));
        JsonNode sessionBody = json.readTree(newSessionCheck.body());
        assertThat(sessionBody.path("authenticated").asBoolean()).isTrue();
        assertThat(sessionBody.path("user").path("email").asString()).isEqualTo("second@example.com");
    }

    @Test
    void ac_01_04_sessionCookieSurvivesServerRestart() throws Exception {
        String sessionCookie;
        UUID userId;

        try (ConfigurableApplicationContext firstInstance = startStandaloneServer()) {
            int firstPort = ((WebServerApplicationContext) firstInstance).getWebServer().getPort();
            String csrf = csrfToken(firstPort);
            HttpResponse<String> register = send(postJson(firstPort, "/api/v1/auth/register", csrf, null, """
                    {
                      "email": "persistent@example.com",
                      "password": "strong-password-123",
                      "fullName": "Persistent User",
                      "locale": "es"
                    }
                    """));
            assertThat(register.statusCode()).isEqualTo(201);
            sessionCookie = cookiePair(sessionSetCookie(register));
            userId = UUID.fromString(json.readTree(register.body()).path("user").path("id").asString());
        }

        // Fresh JVM server context pointing at the same PostgreSQL database.
        try (ConfigurableApplicationContext secondInstance = startStandaloneServer()) {
            int secondPort = ((WebServerApplicationContext) secondInstance).getWebServer().getPort();
            HttpResponse<String> sessionAfterRestart = send(get(secondPort, "/api/v1/auth/session")
                    .header("Cookie", sessionCookie));

            assertThat(sessionAfterRestart.statusCode()).isEqualTo(200);
            JsonNode body = json.readTree(sessionAfterRestart.body());
            assertThat(body.path("authenticated").asBoolean()).isTrue();
            assertThat(body.path("user").path("id").asString()).isEqualTo(userId.toString());
            assertThat(body.path("user").path("email").asString()).isEqualTo("persistent@example.com");
        }
    }

    @Test
    void ac_01_06_resettingPasswordEndsBothOpenSessions() throws Exception {
        String csrf = csrfToken(port);

        HttpResponse<String> firstLogin = send(postJson(port, "/api/v1/auth/register", csrf, null, """
                {
                  "email": "two-devices@example.com",
                  "password": "initial-password-123",
                  "fullName": "Two Devices",
                  "locale": "es"
                }
                """));
        assertThat(firstLogin.statusCode()).isEqualTo(201);
        String sessionOne = cookiePair(sessionSetCookie(firstLogin));

        HttpResponse<String> secondLogin = send(postJson(port, "/api/v1/auth/login", csrf, null, """
                {"email": "two-devices@example.com", "password": "initial-password-123"}
                """));
        assertThat(secondLogin.statusCode()).isEqualTo(200);
        String sessionTwo = cookiePair(sessionSetCookie(secondLogin));
        assertThat(sessionTwo).isNotEqualTo(sessionOne);

        // Both sessions are active and indexed under the user id.
        for (String cookie : List.of(sessionOne, sessionTwo)) {
            HttpResponse<String> check = send(get(port, "/api/v1/auth/session").header("Cookie", cookie));
            assertThat(json.readTree(check.body()).path("authenticated").asBoolean()).isTrue();
        }
        assertThat(count("spring_session")).isEqualTo(2);

        // Request and apply password reset (carrying sessionOne to verify even the caller's session is ended).
        assertThat(send(postJson(port, "/api/v1/auth/forgot-password", csrf, null, """
                {"email": "two-devices@example.com"}
                """)).statusCode()).isEqualTo(204);

        String resetToken = jdbc.sql("""
                        SELECT payload ->> 'token'
                        FROM outbox_message
                        WHERE type = 'reset-password'
                        ORDER BY id DESC
                        LIMIT 1
                        """)
                .query(String.class)
                .single();

        HttpResponse<String> reset = send(postJson(port, "/api/v1/auth/reset-password", csrf, sessionOne, """
                {"token": "%s", "password": "updated-password-456"}
                """.formatted(resetToken)));
        assertThat(reset.statusCode()).isEqualTo(204);

        // Both sessions are ended.
        assertThat(count("spring_session")).isZero();
        for (String cookie : List.of(sessionOne, sessionTwo)) {
            HttpResponse<String> check = send(get(port, "/api/v1/auth/session").header("Cookie", cookie));
            assertThat(json.readTree(check.body()).path("authenticated").asBoolean()).isFalse();
        }

        // Old password no longer works; new password works.
        assertThat(send(postJson(port, "/api/v1/auth/login", csrf, null, """
                {"email": "two-devices@example.com", "password": "initial-password-123"}
                """)).statusCode()).isEqualTo(401);
        assertThat(send(postJson(port, "/api/v1/auth/login", csrf, null, """
                {"email": "two-devices@example.com", "password": "updated-password-456"}
                """)).statusCode()).isEqualTo(200);
    }

    @Test
    void parallelWrongLoginsAllowAtMostTenInvalidCredentialsAndRateLimitTheRest() throws Exception {
        String csrf = csrfToken(port);
        assertThat(send(postJson(port, "/api/v1/auth/register", csrf, null, """
                {
                  "email": "parallel-login@example.com",
                  "password": "the-right-password",
                  "fullName": "Parallel Login",
                  "locale": "es"
                }
                """)).statusCode()).isEqualTo(201);

        int attempts = 60;
        CountDownLatch ready = new CountDownLatch(attempts);
        CountDownLatch go = new CountDownLatch(1);
        List<HttpResponse<String>> responses = new ArrayList<>(attempts);

        try (ExecutorService pool = Executors.newFixedThreadPool(attempts)) {
            List<Future<HttpResponse<String>>> futures = new ArrayList<>(attempts);
            for (int i = 0; i < attempts; i++) {
                futures.add(pool.submit(() -> {
                    ready.countDown();
                    go.await();
                    return send(postJson(port, "/api/v1/auth/login", csrf, null, """
                            {"email": "parallel-login@example.com", "password": "wrong-password"}
                            """));
                }));
            }
            ready.await();
            go.countDown();
            for (Future<HttpResponse<String>> future : futures) {
                responses.add(future.get());
            }
        }

        List<HttpResponse<String>> unauthorized = responses.stream()
                .filter(response -> response.statusCode() == 401)
                .toList();
        List<HttpResponse<String>> rateLimited = responses.stream()
                .filter(response -> response.statusCode() == 429)
                .toList();

        assertThat(unauthorized.size()).isBetween(1, 10);
        assertThat(unauthorized).allSatisfy(response ->
                assertThat(json.readTree(response.body()).path("code").asString()).isEqualTo("INVALID_CREDENTIALS"));
        assertThat(rateLimited).hasSize(attempts - unauthorized.size());
        assertThat(rateLimited).allSatisfy(response ->
                assertThat(json.readTree(response.body()).path("code").asString()).isEqualTo("RATE_LIMITED"));
    }

    @Test
    void parallelRegistrationsForTheSameEmailCreateOneAccountAndReturnConflictForTheRest() throws Exception {
        String csrf = csrfToken(port);
        int attempts = 5;
        CountDownLatch ready = new CountDownLatch(attempts);
        CountDownLatch go = new CountDownLatch(1);
        List<HttpResponse<String>> responses = new ArrayList<>(attempts);

        try (ExecutorService pool = Executors.newFixedThreadPool(attempts)) {
            List<Future<HttpResponse<String>>> futures = new ArrayList<>(attempts);
            for (int i = 0; i < attempts; i++) {
                String email = i % 2 == 0 ? "race@example.com" : "RACE@Example.COM";
                futures.add(pool.submit(() -> {
                    ready.countDown();
                    go.await();
                    return send(postJson(port, "/api/v1/auth/register", csrf, null, """
                            {
                              "email": "%s",
                              "password": "strong-password-123",
                              "fullName": "Race User",
                              "locale": "es"
                            }
                            """.formatted(email)));
                }));
            }
            ready.await();
            go.countDown();
            for (Future<HttpResponse<String>> future : futures) {
                responses.add(future.get());
            }
        }

        List<HttpResponse<String>> created = responses.stream()
                .filter(response -> response.statusCode() == 201)
                .toList();
        List<HttpResponse<String>> conflicts = responses.stream()
                .filter(response -> response.statusCode() == 409)
                .toList();

        assertThat(created).hasSize(1);
        assertThat(conflicts).hasSize(attempts - 1);
        assertThat(conflicts).allSatisfy(response ->
                assertThat(json.readTree(response.body()).path("code").asString())
                        .isEqualTo("EMAIL_ALREADY_REGISTERED"));
        assertThat(count("app_user")).isOne();
        assertThat(count("outbox_message")).isOne();
    }

    @Test
    void emptyAppDemoEnabledStartsWithDemoOffAndOnlyTrueTurnsItOn() throws Exception {
        try (ConfigurableApplicationContext emptyDemo = startStandaloneServer(Map.of("APP_DEMO_ENABLED", ""))) {
            int serverPort = ((WebServerApplicationContext) emptyDemo).getWebServer().getPort();
            HttpResponse<String> response = send(get(serverPort, "/api/v1/auth/session"));

            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(json.readTree(response.body()).path("demo").asBoolean()).isFalse();
        }

        try (ConfigurableApplicationContext enabledDemo = startStandaloneServer(Map.of("APP_DEMO_ENABLED", "true"))) {
            int serverPort = ((WebServerApplicationContext) enabledDemo).getWebServer().getPort();
            HttpResponse<String> response = send(get(serverPort, "/api/v1/auth/session"));

            assertThat(response.statusCode()).isEqualTo(200);
            assertThat(json.readTree(response.body()).path("demo").asBoolean()).isTrue();
        }
    }

    private ConfigurableApplicationContext startStandaloneServer() {
        return startStandaloneServer(Map.of());
    }

    private ConfigurableApplicationContext startStandaloneServer(Map<String, String> overrides) {
        Map<String, String> variables = new LinkedHashMap<>();
        variables.put("spring.datasource.url", POSTGRES.getJdbcUrl());
        variables.put("spring.datasource.username", POSTGRES.getUsername());
        variables.put("spring.datasource.password", POSTGRES.getPassword());
        variables.put("APP_BASE_URL", "http://localhost:4200");
        variables.put("APP_MANAGE_TOKEN_SECRET", "restart-test-secret-of-at-least-32-chars");
        variables.put("APP_PAYMENTS_PROVIDER", "fake");
        variables.put("APP_MAIL_FROM", "no-reply@doblepared.test");
        variables.put("spring.mail.host", "localhost");
        variables.put("spring.mail.port", "1");
        variables.put("BACKEND_PORT", "0");
        variables.putAll(overrides);

        SpringApplication application = new SpringApplication(DobleParedApplication.class);
        StandardEnvironment environment = new StandardEnvironment();
        environment.getPropertySources().remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
        application.setEnvironment(environment);
        return application.run(variables.entrySet().stream()
                .map(entry -> "--" + entry.getKey() + "=" + entry.getValue())
                .toArray(String[]::new));
    }

    private String csrfToken(int serverPort) throws Exception {
        HttpResponse<String> response = send(get(serverPort, "/api/v1/auth/session"));
        String setCookie = response.headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith("XSRF-TOKEN="))
                .findFirst()
                .orElseThrow();
        assertThat(setCookie).doesNotContain("HttpOnly");
        return setCookie.substring("XSRF-TOKEN=".length(), setCookie.indexOf(';'));
    }

    private HttpRequest.Builder get(int serverPort, String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + serverPort + path)).GET();
    }

    private HttpRequest.Builder postJson(int serverPort, String path, String csrf, String sessionCookie, String body) {
        HttpRequest.Builder builder = HttpRequest.newBuilder(URI.create("http://localhost:" + serverPort + path))
                .header("Content-Type", "application/json")
                .header("X-XSRF-TOKEN", csrf)
                .header("Cookie", combineCookies(csrf, sessionCookie))
                .POST(HttpRequest.BodyPublishers.ofString(body));
        return builder;
    }

    private HttpRequest.Builder postEmpty(int serverPort, String path, String csrf, String sessionCookie) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + serverPort + path))
                .header("X-XSRF-TOKEN", csrf)
                .header("Cookie", combineCookies(csrf, sessionCookie))
                .POST(HttpRequest.BodyPublishers.noBody());
    }

    private static String combineCookies(String csrf, String sessionCookie) {
        return sessionCookie == null ? "XSRF-TOKEN=" + csrf : "XSRF-TOKEN=" + csrf + "; " + sessionCookie;
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws IOException, InterruptedException {
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String sessionSetCookie(HttpResponse<String> response) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith("SESSION="))
                .findFirst()
                .orElseThrow();
    }

    private static String cookiePair(String setCookie) {
        return setCookie.substring(0, setCookie.indexOf(';'));
    }

    private static String allSetCookies(HttpResponse<String> response) {
        return response.headers().allValues("Set-Cookie").stream().collect(Collectors.joining("\n"));
    }
}
