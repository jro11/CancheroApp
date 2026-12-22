package com.courtbooking.payment.internal;

import java.time.Clock;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Component;

/**
 * Where a notification of the provider enters, once its adapter trusts who sent it.
 * It is stored for auditing and only its order id is used: the state is asked to the
 * provider (spec 04).
 */
@Component
public class PaymentNotifications {

    private final PaymentStore store;
    private final Gateways gateways;
    private final PaymentProcessor processor;
    private final Clock clock;

    PaymentNotifications(PaymentStore store, Gateways gateways, PaymentProcessor processor, Clock clock) {
        this.store = store;
        this.gateways = gateways;
        this.processor = processor;
        this.clock = clock;
    }

    /**
     * Stores and processes. A failure is noted in the event and thrown. An event that was
     * not processed to the end is processed again by {@link Reconciliation}, also when the
     * process died in between.
     */
    public void receive(String providerOrderId, @Nullable String action, String payload) {
        handle(record(providerOrderId, action, payload), providerOrderId);
    }

    /** @param payload the body as it arrived, which has to be JSON */
    public UUID record(String providerOrderId, @Nullable String action, String payload) {
        return store.insertWebhookEvent(gateways.provider(), providerOrderId, action, payload, clock.instant());
    }

    public void handle(UUID eventId, String providerOrderId) {
        try {
            processor.process(providerOrderId);
        } catch (RuntimeException failure) {
            store.finishWebhookEvent(eventId, clock.instant(), failure.getClass().getSimpleName());
            throw failure;
        }
        store.finishWebhookEvent(eventId, clock.instant(), null);
    }
}
