package com.courtbooking.payment.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.payment.Checkout;
import com.courtbooking.payment.CheckoutDetails;
import com.courtbooking.payment.NewPayment;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.Payments;
import com.courtbooking.payment.RefundReason;
import com.courtbooking.shared.ApiException;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class JdbcPayments implements Payments {

    /** The return page asks every 2 seconds; the provider is asked at most every 5 (spec 04). */
    private static final Duration STALE_AFTER = Duration.ofSeconds(5);

    private static final Logger log = LoggerFactory.getLogger(JdbcPayments.class);

    private final PaymentStore store;
    private final Gateways gateways;
    private final PaymentProcessor processor;
    private final EntityManager entityManager;
    private final Clock clock;

    JdbcPayments(PaymentStore store, Gateways gateways, PaymentProcessor processor, EntityManager entityManager,
            Clock clock) {
        this.store = store;
        this.gateways = gateways;
        this.processor = processor;
        this.entityManager = entityManager;
        this.clock = clock;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public UUID open(NewPayment payment) {
        // The booking may still be only in the memory of JPA, and the payment points to it.
        entityManager.flush();
        return store.insert(payment, gateways.provider(), clock.instant());
    }

    @Override
    @Transactional(propagation = Propagation.NEVER)
    public Checkout checkout(UUID paymentId, CheckoutDetails details) {
        PaymentRow payment = store.find(paymentId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (payment.providerOrderId() != null && payment.checkoutUrl() != null) {
            return new Checkout(payment.providerOrderId(), payment.checkoutUrl());
        }
        if (payment.status() != PaymentStatus.CREATED) {
            throw new ApiException(ErrorCode.CONFLICT);
        }
        CheckoutSession session = createOrFind(payment, details);
        store.saveOrder(paymentId, session.providerOrderId(), session.url(), clock.instant());
        PaymentRow saved = store.find(paymentId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        return new Checkout(saved.providerOrderId(), saved.checkoutUrl());
    }

    @Override
    public Optional<PaymentView> ofBooking(UUID bookingId) {
        return store.view(bookingId);
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void requestFullRefund(UUID bookingId, RefundReason reason) {
        Instant now = clock.instant();
        store.lockPaidByBooking(bookingId)
                .ifPresent(payment -> store.insertRefund(payment.id(), payment.amountCents(), reason, now));
    }

    @Override
    @Transactional(propagation = Propagation.NEVER)
    public void checkIfStale(UUID bookingId) {
        Instant now = clock.instant();
        store.claimStaleCheck(gateways.provider(), bookingId, now, now.minus(STALE_AFTER)).ifPresent(payment -> {
            try {
                processor.check(payment);
            } catch (RuntimeException exception) {
                // Reading a booking must not fail because the provider does.
                log.warn("Payment {} could not be checked", payment.id(), exception);
            }
        });
    }

    private CheckoutSession createOrFind(PaymentRow payment, CheckoutDetails details) {
        CheckoutRequest request = new CheckoutRequest(payment.club(), payment.id(), payment.amountCents(),
                payment.currency(), details.title(), details.payerEmail(), details.expiresIn(),
                details.bookingReference());
        try {
            return gateways.active().createCheckout(request);
        } catch (PaymentGatewayException failure) {
            // The order may exist: the answer was lost, or the key was already used.
            log.warn("Payment {}: no checkout from the provider", payment.id(), failure);
            return find(payment).orElseThrow(() -> new ApiException(ErrorCode.PAYMENT_PROVIDER_UNAVAILABLE));
        }
    }

    private Optional<CheckoutSession> find(PaymentRow payment) {
        try {
            PaymentGateway gateway = gateways.active();
            return gateway.findOrder(payment.club(), payment.id().toString(), payment.createdAt())
                    .filter(order -> payment.id().toString().equals(order.externalReference()))
                    .map(order -> order.checkoutUrl() != null ? order
                            : gateway.getOrder(payment.club(), order.id()))
                    .filter(order -> order.checkoutUrl() != null)
                    .map(order -> new CheckoutSession(order.id(), order.checkoutUrl()));
        } catch (PaymentGatewayException failure) {
            log.warn("Payment {}: the provider could not be searched", payment.id(), failure);
            return Optional.empty();
        }
    }
}
