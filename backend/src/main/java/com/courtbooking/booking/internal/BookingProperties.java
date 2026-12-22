package com.courtbooking.booking.internal;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotBlank;
import org.hibernate.validator.constraints.URL;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.validation.annotation.Validated;

/**
 * @param baseUrl           where players open the app; links in emails start with it
 * @param manageTokenSecret signs the links that let a guest manage a booking
 */
@Validated
@ConfigurationProperties("app")
record BookingProperties(@NotBlank @URL String baseUrl, @NotBlank String manageTokenSecret) {

    private static final int MINIMUM_SECRET_LENGTH = 32;

    // Not @Size on the component: a failed constraint prints the rejected value.
    @AssertTrue(message = "APP_MANAGE_TOKEN_SECRET needs at least " + MINIMUM_SECRET_LENGTH + " characters")
    boolean isManageTokenSecretLongEnough() {
        return manageTokenSecret == null || manageTokenSecret.isBlank()
                || manageTokenSecret.length() >= MINIMUM_SECRET_LENGTH;
    }

    @Override
    public String toString() {
        return "BookingProperties[baseUrl=" + baseUrl + ", manageTokenSecret=***]";
    }
}
