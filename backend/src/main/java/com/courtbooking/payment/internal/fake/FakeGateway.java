package com.courtbooking.payment.internal.fake;

import com.courtbooking.payment.internal.CheckoutRequest;
import com.courtbooking.payment.internal.CheckoutSession;
import com.courtbooking.payment.internal.ClubId;
import com.courtbooking.payment.internal.OrderNotFoundException;
import com.courtbooking.payment.internal.OrderStatus;
import com.courtbooking.payment.internal.PaymentGateway;
import com.courtbooking.payment.internal.PaymentGatewayException;
import com.courtbooking.payment.internal.ProviderOrder;
import com.courtbooking.payment.internal.ProviderRefund;
import com.courtbooking.payment.internal.RefundRequest;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.function.UnaryOperator;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * A payment provider in memory, for development, tests and the demo. It forgets its
 * orders when the application restarts.
 *
 * <p>Tests tell it to fail ({@link #failNext}), to do what was asked and lose the
 * answer ({@link #loseNextAnswer}) or to take its time ({@link #beforeCall},
 * {@link #afterCall}). It refuses to be called inside a database transaction, so
 * every test also checks that rule.
 */
@Component
@ConditionalOnProperty(name = "app.payments.provider", havingValue = "fake")
public class FakeGateway implements PaymentGateway {

    public enum Operation { CREATE, GET, FIND, REFUND }

    private final Map<String, ProviderOrder> orders = new HashMap<>();
    private final Map<String, String> orderIdsByReference = new HashMap<>();
    private final Map<Operation, Integer> failures = new EnumMap<>(Operation.class);
    private final Map<Operation, Integer> lostAnswers = new EnumMap<>(Operation.class);
    private final Map<Operation, Runnable> before = new EnumMap<>(Operation.class);
    private final Map<Operation, Runnable> after = new EnumMap<>(Operation.class);
    private final Map<Operation, Integer> calls = new EnumMap<>(Operation.class);
    private final Map<String, Integer> refunds = new HashMap<>();
    private final List<UUID> refundKeys = new ArrayList<>();

    @Override
    public CheckoutSession createCheckout(CheckoutRequest request) {
        return call(Operation.CREATE, () -> {
            String reference = request.paymentId().toString();
            String orderId = orderIdsByReference.computeIfAbsent(reference, key -> "fake-" + UUID.randomUUID());
            String url = "/dev/checkout/" + orderId + "?reference="
                    + URLEncoder.encode(request.bookingReference(), StandardCharsets.UTF_8);
            orders.putIfAbsent(orderId, new ProviderOrder(orderId, OrderStatus.PENDING, "pending",
                    request.amountCents(), request.currency(), reference, url));
            return new CheckoutSession(orderId, url);
        });
    }

    @Override
    public ProviderOrder getOrder(ClubId club, String providerOrderId) {
        return call(Operation.GET, () -> required(providerOrderId));
    }

    @Override
    public Optional<ProviderOrder> findOrder(ClubId club, String externalReference, Instant createdAt) {
        return call(Operation.FIND, () -> Optional.ofNullable(orderIdsByReference.get(externalReference))
                .map(orders::get));
    }

    @Override
    public ProviderRefund refund(RefundRequest request) {
        synchronized (this) {
            refundKeys.add(request.refundId());
        }
        return call(Operation.REFUND, () -> {
            ProviderOrder order = required(request.providerOrderId());
            if (order.status() != OrderStatus.REFUNDED) {
                if (order.status() != OrderStatus.PAID) {
                    throw new PaymentGatewayException("The order is not paid: " + order.providerStatus());
                }
                change(order.id(), OrderStatus.REFUNDED);
                refunds.merge(order.id(), 1, Integer::sum);
            }
            return new ProviderRefund(order.id());
        });
    }

    /** The payer finishes the checkout. Empty when there is no such order; a finished one does not change. */
    public synchronized Optional<OrderStatus> resolve(String orderId, boolean approved) {
        ProviderOrder order = orders.get(orderId);
        if (order == null) {
            return Optional.empty();
        }
        if (order.status() == OrderStatus.PENDING) {
            change(orderId, approved ? OrderStatus.PAID : OrderStatus.FAILED);
        }
        return Optional.of(orders.get(orderId).status());
    }

    public synchronized void change(String orderId, OrderStatus status) {
        replace(orderId, order -> new ProviderOrder(order.id(), status, status.name().toLowerCase(Locale.ROOT),
                order.amountCents(), order.currency(), order.externalReference(), order.checkoutUrl()));
    }

    /** The order says it was paid with another amount or currency than what was asked. */
    public synchronized void changeAmount(String orderId, long amountCents, String currency) {
        replace(orderId, order -> new ProviderOrder(order.id(), order.status(), order.providerStatus(), amountCents,
                currency, order.externalReference(), order.checkoutUrl()));
    }

    public synchronized void changeReference(String orderId, String externalReference) {
        replace(orderId, order -> new ProviderOrder(order.id(), order.status(), order.providerStatus(),
                order.amountCents(), order.currency(), externalReference, order.checkoutUrl()));
    }

    /** The next calls fail before anything is done. */
    public synchronized void failNext(Operation operation, int times) {
        failures.put(operation, times);
    }

    /** The next calls do what was asked and then fail, as when the answer is lost on the way. */
    public synchronized void loseNextAnswer(Operation operation) {
        lostAnswers.merge(operation, 1, Integer::sum);
    }

    /** Runs before every call of the operation, outside the lock of the fake. */
    public synchronized void beforeCall(Operation operation, Runnable action) {
        before.put(operation, action);
    }

    /** Runs after the provider did its work and before it answers. */
    public synchronized void afterCall(Operation operation, Runnable action) {
        after.put(operation, action);
    }

    public synchronized int calls(Operation operation) {
        return calls.getOrDefault(operation, 0);
    }

    /** How many times money went back for the order. */
    public synchronized int timesRefunded(String orderId) {
        return refunds.getOrDefault(orderId, 0);
    }

    /** The idempotency key of every refund request, in order. */
    public synchronized List<UUID> refundKeys() {
        return List.copyOf(refundKeys);
    }

    public synchronized void reset() {
        orders.clear();
        orderIdsByReference.clear();
        failures.clear();
        lostAnswers.clear();
        before.clear();
        after.clear();
        calls.clear();
        refunds.clear();
        refundKeys.clear();
    }

    private <T> T call(Operation operation, Supplier<T> work) {
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            throw new IllegalStateException("The provider was called inside a database transaction: " + operation);
        }
        hook(before, operation);
        T answer;
        synchronized (this) {
            calls.merge(operation, 1, Integer::sum);
            if (consume(failures, operation)) {
                throw new PaymentGatewayException("Fake failure of " + operation);
            }
            answer = work.get();
        }
        hook(after, operation);
        synchronized (this) {
            if (consume(lostAnswers, operation)) {
                throw new PaymentGatewayException("Fake lost answer of " + operation);
            }
        }
        return answer;
    }

    private void hook(Map<Operation, Runnable> hooks, Operation operation) {
        Runnable action;
        synchronized (this) {
            action = hooks.get(operation);
        }
        if (action != null) {
            action.run();
        }
    }

    private static boolean consume(Map<Operation, Integer> pending, Operation operation) {
        int left = pending.getOrDefault(operation, 0);
        if (left > 0) {
            pending.put(operation, left - 1);
        }
        return left > 0;
    }

    private ProviderOrder required(String orderId) {
        ProviderOrder order = orders.get(orderId);
        if (order == null) {
            throw new OrderNotFoundException(orderId);
        }
        return order;
    }

    private void replace(String orderId, UnaryOperator<ProviderOrder> change) {
        orders.put(orderId, change.apply(required(orderId)));
    }
}
