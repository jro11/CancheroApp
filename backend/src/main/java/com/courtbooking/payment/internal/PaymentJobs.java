package com.courtbooking.payment.internal;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** When the jobs of payment run. Turned off by the tests, which call them themselves. */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
@ConditionalOnProperty(name = "app.payments.jobs.enabled", havingValue = "true", matchIfMissing = true)
class PaymentJobs {

    private static final String EVERY_MINUTE = "PT1M";

    private final Reconciliation reconciliation;
    private final RefundSender refunds;

    PaymentJobs(Reconciliation reconciliation, RefundSender refunds) {
        this.reconciliation = reconciliation;
        this.refunds = refunds;
    }

    @Scheduled(initialDelayString = EVERY_MINUTE, fixedDelayString = EVERY_MINUTE)
    void reconcilePayments() {
        reconciliation.run();
    }

    @Scheduled(initialDelayString = EVERY_MINUTE, fixedDelayString = EVERY_MINUTE)
    void sendRefunds() {
        refunds.run();
    }
}
