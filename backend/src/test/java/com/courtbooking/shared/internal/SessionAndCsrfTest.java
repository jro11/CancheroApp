package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.shared.SignedInUser;
import com.courtbooking.testing.IntegrationTest;
import com.courtbooking.testing.TestData;
import jakarta.servlet.Filter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.core.Ordered;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** A real server, a real HTTP client and real cookies: what the single-page app does. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@Import({SessionAndCsrfTest.Probe.class, SessionAndCsrfTest.FailingFilter.class})
class SessionAndCsrfTest extends IntegrationTest {

    private static final String PROBE = "/api/v1/dev/probe";

    @LocalServerPort
    private int port;

    private final HttpClient http = HttpClient.newHttpClient();

    @RestController
    static class Probe {

        private final SignedInUser signedInUser;
        private final TestData data;

        Probe(SignedInUser signedInUser, TestData data) {
            this.signedInUser = signedInUser;
            this.data = data;
        }

        @PostMapping("/dev/probe/write")
        void write() {
            data.user("written@example.com");
        }

        @GetMapping("/dev/probe/who")
        String who() {
            return signedInUser.id().map(UUID::toString).orElse("guest");
        }

        /** Stores the authentication in the session, as logging in will do. */
        @PostMapping("/dev/probe/sign-in")
        void signIn(@RequestParam UUID id, HttpServletRequest request, HttpServletResponse response) {
            SecurityContext context = SecurityContextHolder.createEmptyContext();
            context.setAuthentication(
                    UsernamePasswordAuthenticationToken.authenticated(id.toString(), null, List.of()));
            new HttpSessionSecurityContextRepository().saveContext(context, request, response);
        }
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class FailingFilter {

        @Bean
        FilterRegistrationBean<Filter> failingFilterRegistration() {
            Filter failing = (request, response, chain) -> {
                if (((HttpServletRequest) request).getRequestURI().endsWith("/filter-failure")) {
                    throw new IllegalStateException("the session store is down");
                }
                chain.doFilter(request, response);
            };
            FilterRegistrationBean<Filter> registration = new FilterRegistrationBean<>(failing);
            registration.setOrder(Ordered.HIGHEST_PRECEDENCE + 1);
            return registration;
        }
    }

    @Test
    void ac_01_07_postWithoutTheCsrfHeaderIsForbiddenAndChangesNothing() throws Exception {
        String token = csrfToken();

        HttpResponse<String> noHeader = send(request("POST", PROBE + "/write")
                .header("Cookie", "XSRF-TOKEN=" + token));
        HttpResponse<String> wrongHeader = send(request("POST", PROBE + "/write")
                .header("Cookie", "XSRF-TOKEN=" + token)
                .header("X-XSRF-TOKEN", UUID.randomUUID().toString()));

        assertThat(List.of(noHeader, wrongHeader)).allSatisfy(response -> {
            assertThat(response.statusCode()).isEqualTo(403);
            assertThat(response.body()).contains("\"code\":\"FORBIDDEN\"");
        });
        assertThat(count("app_user")).isZero();

        HttpResponse<String> withHeader = send(request("POST", PROBE + "/write")
                .header("Cookie", "XSRF-TOKEN=" + token)
                .header("X-XSRF-TOKEN", token));

        assertThat(withHeader.statusCode()).isEqualTo(200);
        assertThat(count("app_user")).isOne();
    }

    @Test
    void aGuestGetsNoSession() throws Exception {
        HttpResponse<String> response = send(request("GET", "/api/v1/clubs"));
        HttpResponse<String> rejected = send(request("GET", "/api/v1/me/bookings"));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(rejected.statusCode()).isEqualTo(401);
        assertThat(cookies(response) + cookies(rejected)).doesNotContain("SESSION=");
        assertThat(count("spring_session")).isZero();
    }

    @Test
    void theSessionIsStoredInPostgresAndItsCookieIsProtected() throws Exception {
        UUID userId = UUID.randomUUID();

        String session = signInOverHttp(userId);

        assertThat(session).contains("HttpOnly").contains("Secure").contains("SameSite=Lax")
                .contains("Max-Age=34560000");
        assertThat(jdbc.sql("SELECT principal_name FROM spring_session").query(String.class).single())
                .isEqualTo(userId.toString());
        assertThat(jdbc.sql("SELECT max_inactive_interval FROM spring_session").query(Integer.class).single())
                .isEqualTo(30 * 24 * 60 * 60);

        String cookie = session.substring(0, session.indexOf(';'));
        assertThat(send(request("GET", PROBE + "/who").header("Cookie", cookie)).body())
                .isEqualTo(userId.toString());
        assertThat(send(request("GET", PROBE + "/who")).body()).isEqualTo("guest");
    }

    @Test
    void aSessionCookieThatNoLongerExistsIsAGuest() throws Exception {
        HttpResponse<String> response = send(request("GET", PROBE + "/who")
                .header("Cookie", "SESSION=ZGVsZXRlZA=="));

        assertThat(response.statusCode()).isEqualTo(200);
        assertThat(response.body()).isEqualTo("guest");
    }

    @Test
    void aRequestTheFirewallRejectsIsStillProblemJson() throws Exception {
        HttpResponse<String> response = send(request("GET", "/api/v1/clubs;x=1"));

        assertThat(response.statusCode()).isEqualTo(400);
        assertThat(response.headers().firstValue("Content-Type")).hasValue("application/problem+json");
        assertThat(response.body()).contains("\"code\":\"VALIDATION_FAILED\"")
                .contains(response.headers().firstValue("X-Request-Id").orElseThrow());
    }

    @Test
    void aFailingFilterIsStillProblemJson() throws Exception {
        HttpResponse<String> response = send(request("GET", PROBE + "/filter-failure"));

        assertThat(response.statusCode()).isEqualTo(500);
        assertThat(response.headers().firstValue("Content-Type")).hasValue("application/problem+json");
        assertThat(response.body()).contains("\"code\":\"INTERNAL_ERROR\"")
                .contains(response.headers().firstValue("X-Request-Id").orElseThrow())
                .doesNotContain("session store");
    }

    @Test
    void onlyHealthIsExposedByActuator() throws Exception {
        assertThat(send(request("GET", "/actuator/health/readiness")).statusCode()).isEqualTo(200);
        assertThat(send(request("GET", "/actuator/env")).statusCode()).isEqualTo(401);
    }

    private String csrfToken() throws Exception {
        String cookie = cookies(send(request("GET", "/api/v1/clubs")));
        assertThat(cookie).startsWith("XSRF-TOKEN=");
        // Readable by JavaScript: the app copies it into the header.
        assertThat(cookie).doesNotContain("HttpOnly");
        return cookie.substring("XSRF-TOKEN=".length(), cookie.indexOf(';'));
    }

    private String signInOverHttp(UUID userId) throws Exception {
        String token = csrfToken();
        HttpResponse<String> response = send(request("POST", PROBE + "/sign-in?id=" + userId)
                .header("Cookie", "XSRF-TOKEN=" + token)
                .header("X-XSRF-TOKEN", token));
        assertThat(response.statusCode()).isEqualTo(200);
        return response.headers().allValues("Set-Cookie").stream()
                .filter(cookie -> cookie.startsWith("SESSION="))
                .findFirst()
                .orElseThrow();
    }

    private HttpRequest.Builder request(String method, String path) {
        return HttpRequest.newBuilder(URI.create("http://localhost:" + port + path))
                .method(method, HttpRequest.BodyPublishers.noBody());
    }

    private HttpResponse<String> send(HttpRequest.Builder request) throws IOException, InterruptedException {
        return http.send(request.build(), HttpResponse.BodyHandlers.ofString());
    }

    private static String cookies(HttpResponse<String> response) {
        return response.headers().allValues("Set-Cookie").stream().collect(Collectors.joining("\n"));
    }
}
