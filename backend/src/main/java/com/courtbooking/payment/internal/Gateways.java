package com.courtbooking.payment.internal;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.stereotype.Component;

/**
 * The adapter of the configured provider. It is looked up when it is used, so an
 * adapter only has to be a bean that exists when its provider is configured.
 */
@Component
class Gateways {

    private final PaymentProperties properties;
    private final ObjectProvider<PaymentGateway> gateway;

    Gateways(PaymentProperties properties, ObjectProvider<PaymentGateway> gateway) {
        this.properties = properties;
        this.gateway = gateway;
    }

    PaymentProvider provider() {
        return properties.provider();
    }

    PaymentGateway active() {
        PaymentGateway active = gateway.getIfAvailable();
        if (active == null) {
            throw new PaymentGatewayException("No adapter for the provider " + provider());
        }
        return active;
    }
}
