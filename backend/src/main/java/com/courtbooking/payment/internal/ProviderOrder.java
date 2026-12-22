package com.courtbooking.payment.internal;

import org.jspecify.annotations.Nullable;

/**
 * @param providerStatus the status in the words of the provider, for the log
 * @param checkoutUrl    empty when the provider does not give it back
 */
public record ProviderOrder(String id, OrderStatus status, String providerStatus, long amountCents, String currency,
                            String externalReference, @Nullable String checkoutUrl) {
}
