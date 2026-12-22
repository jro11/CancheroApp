package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.api.model.RefundStatus;
import com.courtbooking.payment.Checkout;
import com.courtbooking.payment.CheckoutDetails;
import com.courtbooking.payment.NewPayment;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.Payments;
import com.courtbooking.payment.RefundReason;
import com.courtbooking.payment.RefundView;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.Ids;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Consumer;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Stands in for the payment module. It keeps the contract of {@link Payments} strictly:
 * what must run inside a transaction fails outside one, and the other way round.
 */
class FakePayments implements Payments {

    record Refund(UUID bookingId, RefundReason reason) {
    }

    private static final class Payment {
        private final UUID id = Ids.next();
        private final NewPayment request;
        private volatile PaymentStatus status = PaymentStatus.CREATED;
        private volatile String checkoutUrl;
        private volatile RefundReason refund;

        private Payment(NewPayment request) {
            this.request = request;
        }
    }

    private final Map<UUID, Payment> byBooking = new ConcurrentHashMap<>();

    final List<CheckoutDetails> checkouts = new CopyOnWriteArrayList<>();
    final List<Refund> refunds = new CopyOnWriteArrayList<>();
    final AtomicInteger lookups = new AtomicInteger();
    final AtomicInteger staleChecks = new AtomicInteger();

    /** Runs while the provider is being asked. Throwing makes the call fail. */
    volatile Consumer<CheckoutDetails> onCheckout = details -> {
    };
    volatile Consumer<UUID> onStaleCheck = bookingId -> {
    };

    void reset() {
        byBooking.clear();
        checkouts.clear();
        refunds.clear();
        lookups.set(0);
        staleChecks.set(0);
        onCheckout = details -> {
        };
        onStaleCheck = bookingId -> {
        };
    }

    void providerIsDown() {
        onCheckout = details -> {
            throw new ApiException(ErrorCode.PAYMENT_PROVIDER_UNAVAILABLE);
        };
    }

    /** As the reconciliation does when it finds the order whose answer was lost. */
    void findsTheCheckoutLater(UUID bookingId) {
        Payment payment = byBooking.get(bookingId);
        payment.checkoutUrl = "/dev/checkout/" + payment.id;
    }

    void markPaid(UUID bookingId) {
        byBooking.get(bookingId).status = PaymentStatus.PAID;
    }

    NewPayment opened(UUID bookingId) {
        return byBooking.get(bookingId).request;
    }

    List<NewPayment> allOpened() {
        return new ArrayList<>(byBooking.values().stream().map(payment -> payment.request).toList());
    }

    @Override
    public UUID open(NewPayment request) {
        requireTransaction(true);
        Payment payment = new Payment(request);
        assertThat(byBooking.putIfAbsent(request.bookingId(), payment)).isNull();
        undoOnRollback(() -> byBooking.remove(request.bookingId()));
        return payment.id;
    }

    @Override
    public Checkout checkout(UUID paymentId, CheckoutDetails details) {
        requireTransaction(false);
        checkouts.add(details);
        onCheckout.accept(details);
        Payment payment = byBooking.values().stream()
                .filter(candidate -> candidate.id.equals(paymentId))
                .findFirst()
                .orElseThrow();
        payment.checkoutUrl = "/dev/checkout/" + paymentId;
        return new Checkout(paymentId.toString(), payment.checkoutUrl);
    }

    @Override
    public Optional<PaymentView> ofBooking(UUID bookingId) {
        lookups.incrementAndGet();
        return Optional.ofNullable(byBooking.get(bookingId)).map(payment -> new PaymentView(payment.status,
                payment.request.amountCents(), payment.checkoutUrl,
                Optional.ofNullable(payment.refund).map(reason -> new RefundView(RefundStatus.PENDING,
                        payment.request.amountCents(), Optional.empty()))));
    }

    @Override
    public void requestFullRefund(UUID bookingId, RefundReason reason) {
        requireTransaction(true);
        Payment payment = byBooking.get(bookingId);
        if (payment == null || payment.status != PaymentStatus.PAID || payment.refund != null) {
            return;
        }
        payment.refund = reason;
        Refund refund = new Refund(bookingId, reason);
        refunds.add(refund);
        undoOnRollback(() -> {
            payment.refund = null;
            refunds.remove(refund);
        });
    }

    @Override
    public void checkIfStale(UUID bookingId) {
        requireTransaction(false);
        staleChecks.incrementAndGet();
        onStaleCheck.accept(bookingId);
    }

    private static void requireTransaction(boolean required) {
        assertThat(TransactionSynchronizationManager.isActualTransactionActive())
                .as("a transaction is active")
                .isEqualTo(required);
    }

    private static void undoOnRollback(Runnable undo) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCompletion(int status) {
                if (status != STATUS_COMMITTED) {
                    undo.run();
                }
            }
        });
    }
}
