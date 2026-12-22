package com.courtbooking.notification.internal;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/** @param from the sender address of every email */
@Validated
@ConfigurationProperties("app.mail")
record SenderProperties(@NotBlank @Email String from) {
}
