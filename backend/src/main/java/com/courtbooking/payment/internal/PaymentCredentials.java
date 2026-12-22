package com.courtbooking.payment.internal;

import org.springframework.stereotype.Component;

/**
 * The credentials of the provider for a club. Today every club uses the same ones;
 * accounts per club will change only this class (spec 04).
 */
@Component
public class PaymentCredentials {

    private final PaymentProperties properties;

    PaymentCredentials(PaymentProperties properties) {
        this.properties = properties;
    }

    public Credentials forClub(ClubId club) {
        PaymentProperties.Mercadopago mercadopago = properties.mercadopago();
        return new Credentials(mercadopago.accessToken(), mercadopago.webhookSecret());
    }

    public record Credentials(String accessToken, String webhookSecret) {

        @Override
        public String toString() {
            return "Credentials[***]";
        }
    }
}
