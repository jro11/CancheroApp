package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.DobleParedApplication;
import com.courtbooking.api.DevApi;
import com.courtbooking.testing.IntegrationTest;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.StandardEnvironment;

/** Starts the application with variables only, as production does. */
class FakeProviderStartupTest extends IntegrationTest {

    @Test
    void ac_04_08_prodWithTheFakeProviderAndNoDemoDoesNotStart() {
        assertThatThrownBy(() -> start(variables("prod", "fake", null)).close())
                .hasStackTraceContaining("APP_PAYMENTS_PROVIDER=fake is refused with the prod profile");
    }

    @ParameterizedTest
    @ValueSource(strings = {"false", "", "no"})
    void ac_04_08_onlyAnEnabledDemoAllowsTheFakeProviderInProd(String demo) {
        assertThatThrownBy(() -> start(variables("prod", "fake", demo)).close())
                .hasStackTraceContaining("APP_PAYMENTS_PROVIDER=fake is refused");
    }

    @Test
    void ac_04_08_prodStartsWithTheFakeProviderWhenTheDemoIsEnabled() {
        try (ConfigurableApplicationContext context = start(variables("prod", "fake", "true"))) {
            assertThat(context.isRunning()).isTrue();
        }
    }

    @Test
    void theFakeProviderAndItsEndpointDoNotExistWithMercadoPago() {
        try (ConfigurableApplicationContext context = start(variables("prod", "mercadopago", null))) {
            assertThat(context.getBeanNamesForType(DevApi.class)).isEmpty();
            assertThat(context.containsBean("fakeGateway")).isFalse();
            assertThat(context.containsBean("fakeCheckout")).isFalse();
        }
    }

    private static Map<String, String> variables(String profile, String provider, String demo) {
        Map<String, String> variables = new LinkedHashMap<>();
        variables.put("spring.profiles.active", profile);
        variables.put("spring.datasource.url", POSTGRES.getJdbcUrl());
        variables.put("spring.datasource.username", POSTGRES.getUsername());
        variables.put("spring.datasource.password", POSTGRES.getPassword());
        variables.put("APP_BASE_URL", "https://doblepared.example");
        variables.put("APP_MANAGE_TOKEN_SECRET", "a-secret-of-at-least-32-characters");
        variables.put("APP_PAYMENTS_PROVIDER", provider);
        variables.put("MP_ACCESS_TOKEN", "test-token");
        variables.put("MP_WEBHOOK_SECRET", "test-secret");
        variables.put("APP_MAIL_FROM", "no-reply@doblepared.example");
        variables.put("spring.mail.host", "localhost");
        variables.put("BACKEND_PORT", "0");
        variables.put("app.payments.jobs.enabled", "false");
        if (demo != null) {
            variables.put("APP_DEMO_ENABLED", demo);
        }
        return variables;
    }

    private static ConfigurableApplicationContext start(Map<String, String> variables) {
        SpringApplication application = new SpringApplication(DobleParedApplication.class);
        StandardEnvironment environment = new StandardEnvironment();
        environment.getPropertySources().remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME);
        application.setEnvironment(environment);
        return application.run(variables.entrySet().stream()
                .map(entry -> "--" + entry.getKey() + "=" + entry.getValue())
                .toArray(String[]::new));
    }
}
