package com.courtbooking.identity.internal;

import org.jspecify.annotations.Nullable;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
record IdentityProperties(String baseUrl, @Nullable String demoEnabled) {

    boolean isDemoEnabled() {
        return Boolean.parseBoolean(demoEnabled);
    }
}
