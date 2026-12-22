package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;

import com.courtbooking.testing.IntegrationTest;
import com.courtbooking.testing.OpenApiContract;
import com.courtbooking.testing.OpenApiContract.Operation;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpMethod;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Every operation of openapi.yaml is as public, private and CSRF-protected as the contract says. */
class RouteAccessTest extends IntegrationTest {

    @Autowired
    private MockMvc mvc;

    static List<Operation> operations() {
        return OpenApiContract.operations();
    }

    static List<Operation> unsafeOperations() {
        return operations().stream().filter(operation -> !operation.method().equals("GET")).toList();
    }

    @ParameterizedTest
    @MethodSource("operations")
    void onlyPrivateOperationsNeedASession(Operation operation) throws Exception {
        MockHttpServletResponse response = mvc.perform(call(operation).with(csrf())).andReturn().getResponse();

        if (operation.isPublic()) {
            assertThat(response.getStatus()).isNotIn(401, 403);
        } else {
            assertThat(response.getStatus()).isEqualTo(401);
            assertThat(response.getContentAsString()).contains("\"UNAUTHENTICATED\"");
        }
    }

    @ParameterizedTest
    @MethodSource("unsafeOperations")
    void ac_01_07_everyUnsafeOperationButTheWebhookNeedsTheCsrfHeader(Operation operation) throws Exception {
        MockHttpServletResponse guest = mvc.perform(call(operation)).andReturn().getResponse();
        MockHttpServletResponse signedIn = mvc.perform(call(operation).with(user(UUID.randomUUID().toString())))
                .andReturn().getResponse();

        if (operation.path().startsWith("/webhooks/")) {
            assertThat(guest.getStatus()).isNotIn(401, 403);
        } else {
            assertThat(List.of(guest, signedIn)).allSatisfy(response -> {
                assertThat(response.getStatus()).isEqualTo(403);
                assertThat(response.getContentAsString()).contains("\"FORBIDDEN\"");
            });
        }
    }

    private static MockHttpServletRequestBuilder call(Operation operation) {
        String path = operation.path()
                .replace("{slug}", "some-club")
                .replace("{reference}", "ABCDEFGH")
                .replace("{orderId}", "order-1")
                .replace("{outcome}", "approve")
                .replaceAll("\\{\\w+Id}", UUID.randomUUID().toString());
        return request(HttpMethod.valueOf(operation.method()), "/api/v1" + path);
    }
}
