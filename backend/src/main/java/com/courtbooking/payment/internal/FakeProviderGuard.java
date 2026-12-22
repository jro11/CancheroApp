package com.courtbooking.payment.internal;

import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.stereotype.Component;

/**
 * The fake provider lets anyone confirm a booking without paying. In production it is
 * only for the public demo (AC-04-08).
 */
@Component
class FakeProviderGuard {

    FakeProviderGuard(PaymentProperties properties, Environment environment) {
        if (properties.provider() == PaymentProvider.FAKE
                && environment.acceptsProfiles(Profiles.of("prod"))
                && !environment.getProperty("app.demo-enabled", Boolean.class, false)) {
            throw new IllegalStateException(
                    "APP_PAYMENTS_PROVIDER=fake is refused with the prod profile unless APP_DEMO_ENABLED=true");
        }
    }
}
