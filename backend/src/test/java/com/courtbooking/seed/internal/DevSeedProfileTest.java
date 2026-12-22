package com.courtbooking.seed.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.testing.IntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.jdbc.core.simple.JdbcClient;

class DevSeedProfileTest extends IntegrationTest {

    @Autowired
    private ObjectProvider<DevSeed> devSeed;

    @Autowired
    private ObjectProvider<DevSeedRunner> devSeedRunner;

    @Test
    void seedDoesNotActivateInDefaultIntegrationTests() {
        assertThat(devSeed.getIfAvailable()).isNull();
        assertThat(devSeedRunner.getIfAvailable()).isNull();
        assertThat(count("club")).isZero();
    }

    @Test
    void seedNeverActivatesWithProdProfile() {
        ApplicationContextRunner runner = new ApplicationContextRunner()
                .withBean(JdbcClient.class, () -> jdbc)
                .withBean(java.time.Clock.class, () -> clock)
                .withUserConfiguration(DevSeed.class, DevSeedRunner.class);

        runner.withPropertyValues("spring.profiles.active=prod")
                .run(context -> {
                    assertThat(context).doesNotHaveBean(DevSeed.class);
                    assertThat(context).doesNotHaveBean(DevSeedRunner.class);
                });

        runner.withPropertyValues("spring.profiles.active=dev,prod")
                .run(context -> {
                    assertThat(context).doesNotHaveBean(DevSeed.class);
                    assertThat(context).doesNotHaveBean(DevSeedRunner.class);
                });

        runner.withPropertyValues("spring.profiles.active=dev")
                .run(context -> {
                    assertThat(context).hasSingleBean(DevSeed.class);
                    assertThat(context).hasSingleBean(DevSeedRunner.class);
                });
    }
}
