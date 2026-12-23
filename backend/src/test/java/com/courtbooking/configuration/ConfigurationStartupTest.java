package com.courtbooking.configuration;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.DobleParedApplication;
import com.courtbooking.testing.IntegrationTest;
import java.io.PrintWriter;
import java.io.StringWriter;
import java.util.LinkedHashMap;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.core.env.StandardEnvironment;

/**
 * Starts the application as it starts in production: no profile, only environment
 * variables. The environment of the machine that runs the test is left out.
 */
@ExtendWith(OutputCaptureExtension.class)
class ConfigurationStartupTest extends IntegrationTest {

    private static final String SECRET = "a-secret-of-at-least-32-characters";

    @Test
    void startsWithEveryRequiredVariable() {
        try (ConfigurableApplicationContext context = start(variables())) {
            assertThat(context.isRunning()).isTrue();
        }
    }

    @ParameterizedTest
    @CsvSource(textBlock = """
            spring.datasource.url,   Failed to determine a suitable driver class
            APP_BASE_URL,            default message [baseUrl]
            APP_MANAGE_TOKEN_SECRET, default message [manageTokenSecret]
            APP_PAYMENTS_PROVIDER,   default message [provider]
            APP_MAIL_FROM,           default message [from]
            spring.mail.host,        default message [host]
            """)
    void doesNotStartWhenARequiredVariableIsMissing(String variable, String reason) {
        Map<String, String> variables = variables();
        assertThat(variables.remove(variable)).isNotNull();

        assertThatThrownBy(() -> start(variables).close())
                .satisfies(error -> assertThat(stackTrace(error)).contains(reason));
    }

    @Test
    void rejectsAShortSecretWithoutPrintingIt(CapturedOutput output) {
        Map<String, String> variables = variables();
        variables.put("APP_MANAGE_TOKEN_SECRET", "hunter2-too-short");

        assertThatThrownBy(() -> start(variables).close())
                .satisfies(error -> assertThat(stackTrace(error))
                        .contains("needs at least 32 characters")
                        .doesNotContain("hunter2"));
        assertThat(output).contains("needs at least 32 characters").doesNotContain("hunter2");
    }

    @Test
    void mercadoPagoNeedsItsCredentials() {
        Map<String, String> variables = variables();
        variables.put("APP_PAYMENTS_PROVIDER", "mercadopago");

        assertThatThrownBy(() -> start(variables).close())
                .satisfies(error -> assertThat(stackTrace(error)).contains("MP_ACCESS_TOKEN"));

        variables.put("MP_ACCESS_TOKEN", "token");
        variables.put("MP_WEBHOOK_SECRET", "secret");
        try (ConfigurableApplicationContext context = start(variables)) {
            assertThat(context.isRunning()).isTrue();
        }
    }

    @Test
    void theDevProfileBringsTheDevelopmentValues() {
        Map<String, String> variables = variables();
        variables.remove("APP_MANAGE_TOKEN_SECRET");
        variables.put("spring.profiles.active", "dev");

        try (ConfigurableApplicationContext context = start(variables)) {
            assertThat(context.getEnvironment().getProperty("app.manage-token-secret")).isNotBlank();
        }
    }

    private static Map<String, String> variables() {
        Map<String, String> variables = new LinkedHashMap<>();
        // Spring Boot's own names: environment variables are translated to these, arguments are not.
        variables.put("spring.datasource.url", POSTGRES.getJdbcUrl());
        variables.put("spring.datasource.username", POSTGRES.getUsername());
        variables.put("spring.datasource.password", POSTGRES.getPassword());
        variables.put("APP_BASE_URL", "https://doblepared.example");
        variables.put("APP_MANAGE_TOKEN_SECRET", SECRET);
        variables.put("APP_PAYMENTS_PROVIDER", "fake");
        variables.put("APP_MAIL_FROM", "no-reply@doblepared.example");
        variables.put("spring.mail.host", "localhost");
        variables.put("BACKEND_PORT", "0");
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

    private static String stackTrace(Throwable error) {
        StringWriter writer = new StringWriter();
        error.printStackTrace(new PrintWriter(writer));
        return writer.toString();
    }
}
