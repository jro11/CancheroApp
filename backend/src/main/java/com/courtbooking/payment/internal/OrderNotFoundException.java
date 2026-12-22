package com.courtbooking.payment.internal;

/** The provider answered, and it has no such order. */
public class OrderNotFoundException extends PaymentGatewayException {

    public OrderNotFoundException(String providerOrderId) {
        super("The provider has no order " + providerOrderId);
    }
}
