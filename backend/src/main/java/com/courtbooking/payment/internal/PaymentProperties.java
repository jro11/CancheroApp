package com.courtbooking.payment.internal;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.util.StringUtils;
import org.springframework.validation.annotation.Validated;

@Validated
@ConfigurationProperties("app.payments")
record PaymentProperties(@NotNull PaymentProvider provider, @DefaultValue Mercadopago mercadopago) {

    @AssertTrue(message = "MP_ACCESS_TOKEN and MP_WEBHOOK_SECRET are required with the mercadopago provider")
    boolean isMercadopagoConfigured() {
        return provider != PaymentProvider.MERCADO_PAGO
                || StringUtils.hasText(mercadopago.accessToken()) && StringUtils.hasText(mercadopago.webhookSecret());
    }

    record Mercadopago(String accessToken, String webhookSecret) {

        @Override
        public String toString() {
            return "Mercadopago[***]";
        }
    }
}
