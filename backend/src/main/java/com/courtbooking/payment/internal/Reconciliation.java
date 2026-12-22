package com.courtbooking.payment.internal;

import java.time.Clock;
import java.time.Instant;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

/**
 * Notifications get lost, so open payments are asked about (spec 04). And the provider
 * is answered before processing, so it does not send again one that arrived: what was
 * not finished is processed again here, at the same intervals, for 24 hours.
 */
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
        finishNotifications(now);
    }

    private void finishNotifications(Instant now) {
        for (UnfinishedNotification notification : store.unfinishedNotifications(gateways.provider())) {
            UUID paymentId = notification.paymentId();
            if (ReconciliationSchedule.isDue(notification.receivedAt(), notification.lastCheckedAt(), now)
                    && (paymentId == null || store.claimRetry(paymentId, notification.lastCheckedAt(), now))) {
                processAgain(notification, now);
            }
        }
    }

    private void processAgain(UnfinishedNotification notification, Instant now) {
        PaymentProvider provider = gateways.provider();
        String orderId = notification.providerOrderId();
        try {
            processor.process(orderId);
            store.finishNotifications(provider, orderId, now, clock.instant(), null);
        } catch (RuntimeException failure) {
            // Only the name: the message of an exception may carry personal data.
            String error = failure.getClass().getSimpleName();
            if (now.isBefore(notification.receivedAt().plus(ReconciliationSchedule.LIFETIME))) {
                log.warn("Payment {}: its notification could not be processed: {}",
                        notification.paymentId(), error);
                store.finishNotifications(provider, orderId, notification.receivedAt(), null, error);
            } else {
                log.error("Gave up on a notification of payment {} (provider order {}): {}",
                        notification.paymentId(), orderId, error);
                store.finishNotifications(provider, orderId, notification.receivedAt(), clock.instant(),
                        "Gave up: " + error);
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
