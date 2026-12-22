package com.courtbooking.seed.internal;

import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Component;

/** Populates the local development dataset on startup when the {@code dev} profile is active. */
@Component
@Profile("dev & !prod")
class DevSeedRunner implements ApplicationRunner {

    private final DevSeed devSeed;

    DevSeedRunner(DevSeed devSeed) {
        this.devSeed = devSeed;
    }

    @Override
    public void run(ApplicationArguments args) {
        devSeed.seed();
    }
}
