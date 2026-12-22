package com.courtbooking.notification.internal;

import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * Spring configures the mail client only when a host is set, and starts anyway when it
 * is not. Emails are part of a booking, so the host is required.
 */
@Validated
@ConfigurationProperties("spring.mail")
record SmtpProperties(@NotBlank String host) {
}
