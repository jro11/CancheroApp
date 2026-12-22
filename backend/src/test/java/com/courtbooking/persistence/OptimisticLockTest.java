package com.courtbooking.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.booking.internal.BookingEntity;
import com.courtbooking.payment.internal.PaymentEntity;
import com.courtbooking.testing.IntegrationTest;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/** The rows that two writers may change at once carry a version: the second change fails. */
class OptimisticLockTest extends IntegrationTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private PlatformTransactionManager transactionManager;

    @Test
    void aBookingChangedByTwoTransactionsFailsTheSecondOne() {
        UUID booking = booking();

        assertSecondChangeFails(BookingEntity.class, booking, "notes");

        assertThat(column("booking", "notes", booking)).isEqualTo("first");
    }

    @Test
    void aPaymentChangedByTwoTransactionsFailsTheSecondOne() {
        UUID payment = data.payment(booking());

        assertSecondChangeFails(PaymentEntity.class, payment, "providerOrderId");

        assertThat(column("payment", "provider_order_id", payment)).isEqualTo("first");
    }

    private UUID booking() {
        UUID club = data.club().insert();
        return data.booking(club, data.court(club).insert()).insert();
    }

    /** Both transactions load the row before either changes it; the one that loaded first commits last. */
    private <T> void assertSecondChangeFails(Class<T> type, UUID id, String field) {
        TransactionTemplate second = new TransactionTemplate(transactionManager);
        TransactionTemplate first = new TransactionTemplate(transactionManager);
        first.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        assertThatThrownBy(() -> second.executeWithoutResult(outer -> {
            T loaded = entityManager.find(type, id);
            first.executeWithoutResult(
                    inner -> ReflectionTestUtils.setField(entityManager.find(type, id), field, "first"));
            ReflectionTestUtils.setField(loaded, field, "second");
        })).isInstanceOf(ObjectOptimisticLockingFailureException.class);
    }

    private String column(String table, String column, UUID id) {
        return jdbc.sql("SELECT " + column + " FROM " + table + " WHERE id = :id")
                .param("id", id)
                .query(String.class)
                .single();
    }
}
