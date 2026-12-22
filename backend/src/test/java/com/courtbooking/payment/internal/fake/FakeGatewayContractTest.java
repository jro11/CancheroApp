package com.courtbooking.payment.internal.fake;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.payment.internal.PaymentGateway;
import com.courtbooking.payment.internal.PaymentGatewayContractTest;

/** AC-04-10, the half of the fake adapter. */
class FakeGatewayContractTest extends PaymentGatewayContractTest {

    private final FakeGateway fake = new FakeGateway();

    @Override
    protected PaymentGateway gateway() {
        return fake;
    }

    @Override
    protected void payerPays(String providerOrderId) {
        assertThat(fake.resolve(providerOrderId, true)).isPresent();
    }

    @Override
    protected void payerIsRejected(String providerOrderId) {
        assertThat(fake.resolve(providerOrderId, false)).isPresent();
    }
}
