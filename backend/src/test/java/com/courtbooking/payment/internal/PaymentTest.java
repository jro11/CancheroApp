package com.courtbooking.payment.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.api.model.PaymentStatus;
import com.courtbooking.payment.CheckoutDetails;
import com.courtbooking.payment.NewPayment;
import com.courtbooking.payment.PaymentApproved;
import com.courtbooking.payment.PaymentChargedBack;
import com.courtbooking.payment.PaymentRejected;
import com.courtbooking.payment.Payments;
import com.courtbooking.payment.RefundFailed;
import com.courtbooking.payment.RefundSucceeded;
import com.courtbooking.payment.internal.fake.FakeCheckout;
import com.courtbooking.payment.internal.fake.FakeGateway;
import com.courtbooking.shared.Ids;
import com.courtbooking.shared.Outbox;
import com.courtbooking.shared.OutboxMessage;
import com.courtbooking.testing.IntegrationTest;
import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.event.EventListener;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * The application with the fake provider, a listener in the place of {@code booking}
 * and no scheduled jobs: each test runs them when it wants.
 */
@Import(PaymentTest.BookingSideConfiguration.class)
@TestPropertySource(properties = "app.payments.jobs.enabled=false")
abstract class PaymentTest extends IntegrationTest {

    static final long AMOUNT = 720_000;
    static final CheckoutDetails DETAILS = new CheckoutDetails("Seña Cancha 1, 10/01 19:30", "ana@example.com",
            Duration.ofMinutes(10), "K7M2QX9P");

    @Autowired
    Payments payments;
    @Autowired
    PaymentNotifications notifications;
    @Autowired
    PaymentProcessor processor;
    @Autowired
    Reconciliation reconciliation;
    @Autowired
    RefundSender refunds;
    @Autowired
    FakeGateway provider;
    @Autowired
    FakeCheckout checkoutPage;
    @Autowired
    BookingSide booking;
    @Autowired
    TransactionTemplate transaction;

    @BeforeEach
    void resetProvider() {
        provider.reset();
        checkoutPage.reset();
        booking.reset();
    }

    /** A held booking with its payment, before the provider knows about it. */
    Held open() {
        UUID club = data.club().insert();
        UUID bookingId = data.booking(club, data.court(club).insert()).status(BookingStatus.PENDING_PAYMENT).insert();
        UUID paymentId = transaction.execute(status ->
                payments.open(new NewPayment(bookingId, club, AMOUNT, "ARS")));
        return new Held(club, bookingId, paymentId, null);
    }

    /** A held booking whose player is at the checkout. */
    Held checkedOut() {
        Held held = open();
        String orderId = payments.checkout(held.paymentId(), DETAILS).providerOrderId();
        return new Held(held.clubId(), held.bookingId(), held.paymentId(), orderId);
    }

    Held paid() {
        Held held = checkedOut();
        checkoutPage.resolve(held.orderId(), true);
        assertThat(status(held)).isEqualTo(PaymentStatus.PAID);
        return held;
    }

    PaymentStatus status(Held held) {
        return PaymentStatus.valueOf(column("payment", "status", "id", held.paymentId()));
    }

    String column(String table, String column, String key, UUID id) {
        return jdbc.sql("SELECT " + column + "::text FROM " + table + " WHERE " + key + " = :id")
                .param("id", id)
                .query(String.class)
                .single();
    }

    String refundColumn(Held held, String column) {
        return column("refund", column, "payment_id", held.paymentId());
    }

    /** Runs the task in as many threads, all released at once, and returns when all are done. */
    static <T> List<T> atOnce(int threads, Callable<T> task) {
        CountDownLatch start = new CountDownLatch(1);
        try (ExecutorService executor = Executors.newFixedThreadPool(threads)) {
            List<Future<T>> futures = new ArrayList<>();
            for (int thread = 0; thread < threads; thread++) {
                futures.add(executor.submit(() -> {
                    start.await();
                    return task.call();
                }));
            }
            start.countDown();
            List<T> results = new ArrayList<>();
            for (Future<T> future : futures) {
                results.add(future.get(30, TimeUnit.SECONDS));
            }
            return results;
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }

    static void await(CyclicBarrier barrier) {
        try {
            barrier.await(20, TimeUnit.SECONDS);
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }

    record Held(UUID clubId, UUID bookingId, UUID paymentId, String orderId) {
    }

    /** The death of the process: nothing of the application handles an Error. */
    static final class ProcessDied extends Error {
    }

    @TestConfiguration(proxyBeanMethods = false)
    static class BookingSideConfiguration {

        @Bean
        BookingSide bookingSide(Outbox outbox, Clock clock) {
            return new BookingSide(outbox, clock);
        }
    }

    /**
     * Stands for {@code booking} and {@code notification}: it writes an email in the
     * transaction of each confirmation. The key is new every time, so two
     * confirmations would leave two emails.
     */
    static class BookingSide {

        private final Outbox outbox;
        private final Clock clock;
        private final List<Object> events = new CopyOnWriteArrayList<>();
        private volatile Consumer<PaymentApproved> onApproved;
        private volatile Consumer<RefundSucceeded> onRefunded;

        BookingSide(Outbox outbox, Clock clock) {
            this.outbox = outbox;
            this.clock = clock;
        }

        void reset() {
            events.clear();
            onApproved = event -> { };
            onRefunded = event -> { };
        }

        void onApproved(Consumer<PaymentApproved> action) {
            onApproved = action;
        }

        void onRefunded(Consumer<RefundSucceeded> action) {
            onRefunded = action;
        }

        <T> List<T> received(Class<T> type) {
            return events.stream().filter(type::isInstance).map(type::cast).toList();
        }

        @EventListener
        void approved(PaymentApproved event) {
            record(event);
            outbox.enqueue(new OutboxMessage("booking-confirmed", "ana@example.com", Locale.forLanguageTag("es"),
                    "test:" + Ids.next(), clock.instant(), Map.of("bookingId", event.bookingId().toString())));
            onApproved.accept(event);
        }

        @EventListener
        void rejected(PaymentRejected event) {
            record(event);
        }

        @EventListener
        void refunded(RefundSucceeded event) {
            record(event);
            onRefunded.accept(event);
        }

        @EventListener
        void refundFailed(RefundFailed event) {
            record(event);
        }

        @EventListener
        void chargedBack(PaymentChargedBack event) {
            record(event);
        }

        private void record(Object event) {
            assertThat(TransactionSynchronizationManager.isActualTransactionActive())
                    .as("%s is published inside the transaction of its change", event).isTrue();
            events.add(event);
        }
    }
}
