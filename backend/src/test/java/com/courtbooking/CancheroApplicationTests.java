package com.courtbooking;

import static com.tngtech.archunit.lang.syntax.ArchRuleDefinition.classes;
import static org.assertj.core.api.Assertions.assertThat;

import com.tngtech.archunit.core.importer.ClassFileImporter;
import io.github.bucket4j.Bucket;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.wiremock.spring.ConfigureWireMock;
import org.wiremock.spring.EnableWireMock;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@EnableWireMock(@ConfigureWireMock(name = "smoke"))
class CancheroApplicationTests {

    @Value("${app.name}")
    private String appName;

    @Value("${wiremock.server.baseUrl}")
    private String wireMockBaseUrl;

    @Test
    void contextLoadsWithPostgresAndConfiguredStack() {
        assertThat(appName).isEqualTo("Canchero");
        assertThat(wireMockBaseUrl).startsWith("http://localhost:");

        Bucket bucket = Bucket.builder()
            .addLimit(limit -> limit.capacity(1).refillGreedy(1, Duration.ofMinutes(1)))
            .build();
        assertThat(bucket.tryConsume(1)).isTrue();
        assertThat(bucket.tryConsume(1)).isFalse();

        var imported = new ClassFileImporter().importPackages("com.courtbooking");
        classes()
            .that()
            .haveSimpleName("CancheroApplication")
            .should()
            .resideInAPackage("com.courtbooking")
            .check(imported);
    }
}
