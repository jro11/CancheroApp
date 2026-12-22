package com.courtbooking.payment.internal;

import java.time.Instant;
import java.util.Optional;

/**
 * The port to the payment provider (spec 04). Every adapter passes
 * {@code PaymentGatewayContractTest}.
 *
 * <p>No method is ever called inside a database transaction. A call that fails, or
 * whose answer is lost, throws {@link PaymentGatewayException}: the caller assumes
 * that the provider may or may not have done what was asked. Exception messages are
 * stored and logged, so they must not carry personal data or credentials.
 */
public interface PaymentGateway {

    /**
     * Idempotent by {@link CheckoutRequest#paymentId()}: a repeated call never creates a
     * second order. It answers the first one, or fails and {@link #findOrder} finds it.
     */
    CheckoutSession createCheckout(CheckoutRequest request);

    /** {@link OrderNotFoundException} when the provider does not know the order. */
    ProviderOrder getOrder(ClubId club, String providerOrderId);

    /** For a payment whose order id was never saved. */
    Optional<ProviderOrder> findOrder(ClubId club, String externalReference, Instant createdAt);

    /**
     * Full refund, idempotent by {@link RefundRequest#refundId()}. An order that the
     * provider already refunded is a success, not an error.
     */
    ProviderRefund refund(RefundRequest request);
}
