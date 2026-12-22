package com.courtbooking.payment.internal;

import java.time.Clock;
import java.time.Instant;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/** Notifications get lost, so open payments are asked about (spec 04). */
@Component
class Reconciliation {

    private static final Logger log = LoggerFactory.getLogger(Reconciliation.class);

    private final PaymentStore store;
    private final Gateways gateways;
    private final PaymentProcessor processor;
    private final Clock clock;

    Reconciliation(PaymentStore store, Gateways gateways, PaymentProcessor processor, Clock clock) {
        this.store = store;
        this.gateways = gateways;
        this.processor = processor;
        this.clock = clock;
    }

    void run() {
        Instant now = clock.instant();
        for (PaymentRow payment : store.openCreatedBefore(gateways.provider(),
                now.minus(ReconciliationSchedule.FIRST_CHECK))) {
            if (ReconciliationSchedule.isDue(payment.createdAt(), payment.lastCheckedAt(), now)
                    && store.claimCheck(payment, now)) {
                reconcile(payment, now);
            }
        }
    }

    private void reconcile(PaymentRow payment, Instant now) {
        boolean outlived = !now.isBefore(payment.createdAt().plus(ReconciliationSchedule.LIFETIME));
        try {
            try {
                processor.check(payment);
            } catch (OrderNotFoundException unknown) {
                if (!outlived) {
                    throw unknown;
                }
            }
            // Only after the provider answered: without an answer the money may be there.
            if (outlived) {
                processor.expire(payment.id());
            }
        } catch (RuntimeException failure) {
            log.warn("Payment {} could not be reconciled", payment.id(), failure);
        }
    }
}
