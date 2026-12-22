package com.courtbooking.identity.internal;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("app")
record IdentityProperties(String baseUrl, boolean demoEnabled) {
}
