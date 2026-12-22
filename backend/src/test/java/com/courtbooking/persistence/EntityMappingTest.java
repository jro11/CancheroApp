package com.courtbooking.persistence;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.booking.internal.BookingEntity;
import com.courtbooking.booking.internal.BookingSeriesEntity;
import com.courtbooking.club.internal.ClubEntity;
import com.courtbooking.club.internal.CourtEntity;
import com.courtbooking.club.internal.OpeningHoursEntity;
import com.courtbooking.club.internal.PriceRuleEntity;
import com.courtbooking.identity.internal.AppUserEntity;
import com.courtbooking.identity.internal.ClubMemberEntity;
import com.courtbooking.identity.internal.UserTokenEntity;
import com.courtbooking.notification.internal.OutboxMessageEntity;
import com.courtbooking.payment.internal.PaymentEntity;
import com.courtbooking.payment.internal.PaymentWebhookEventEntity;
import com.courtbooking.payment.internal.RefundEntity;
import com.courtbooking.player.internal.FavoriteClubEntity;
import com.courtbooking.player.internal.SlotAlertEntity;
import com.courtbooking.shared.internal.AuditLogEntity;
import com.courtbooking.testing.IntegrationTest;
import jakarta.persistence.EntityManagerFactory;
import jakarta.persistence.Table;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.hibernate.SessionFactory;
import org.hibernate.StatelessSession;
import org.hibernate.engine.spi.SessionFactoryImplementor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class EntityMappingTest extends IntegrationTest {

    /** Ordered so that no table is deleted before the ones that reference it were checked. */
    private static final List<Class<?>> ENTITIES = List.of(
            RefundEntity.class, PaymentWebhookEventEntity.class, PaymentEntity.class, OutboxMessageEntity.class,
            FavoriteClubEntity.class, SlotAlertEntity.class, AuditLogEntity.class, BookingEntity.class,
            BookingSeriesEntity.class, PriceRuleEntity.class, OpeningHoursEntity.class, CourtEntity.class,
            ClubMemberEntity.class, UserTokenEntity.class, ClubEntity.class, AppUserEntity.class);

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Test
    void everyTableOfTheSchemaHasAnEntity() {
        List<String> tables = jdbc.sql("""
                        SELECT tablename FROM pg_tables WHERE schemaname = 'public'
                        AND tablename NOT IN ('flyway_schema_history', 'spring_session', 'spring_session_attributes')
                        """)
                .query(String.class)
                .list();

        assertThat(ENTITIES).map(EntityMappingTest::tableOf).containsExactlyInAnyOrderElementsOf(tables);
        assertThat(entityManagerFactory.getMetamodel().getEntities())
                .map(entity -> (Object) entity.getJavaType())
                .containsExactlyInAnyOrderElementsOf(ENTITIES);
    }

    @Test
    void everyColumnSurvivesBeingReadAndWrittenByItsEntity() {
        insertOneFullRowPerTable();
        Map<String, String> before = new LinkedHashMap<>();
        ENTITIES.forEach(entity -> before.put(tableOf(entity), row(tableOf(entity))));
        // A null would hide a column the entity does not map.
        before.forEach((table, row) -> assertThat(row).as(table).doesNotContain(": null"));

        for (Class<?> entity : ENTITIES) {
            rewrite(entity);
            assertThat(row(tableOf(entity))).as(tableOf(entity)).isEqualTo(before.get(tableOf(entity)));
        }
    }

    /** Jackson 2 is on the test classpath only; JSON columns must be read with what production has. */
    @Test
    void jsonColumnsUseJackson3() {
        var factory = entityManagerFactory.unwrap(SessionFactoryImplementor.class);

        assertThat(factory.getSessionFactoryOptions().getJsonFormatMapper().getClass().getSimpleName())
                .isEqualTo("Jackson3JsonFormatMapper");
    }

    private <T> void rewrite(Class<T> type) {
        try (StatelessSession session = entityManagerFactory.unwrap(SessionFactory.class).openStatelessSession()) {
            var transaction = session.beginTransaction();
            T entity = session.createSelectionQuery("from " + type.getSimpleName(), type).getSingleResult();
            session.createNativeMutationQuery("delete from " + tableOf(type)).executeUpdate();
            session.insert(entity);
            transaction.commit();
        }
    }

    private String row(String table) {
        return jdbc.sql("SELECT to_jsonb(t)::text FROM " + table + " t").query(String.class).single();
    }

    private static String tableOf(Class<?> entity) {
        return entity.getAnnotation(Table.class).name();
    }

    private void insertOneFullRowPerTable() {
        jdbc.sql("""
                INSERT INTO app_user VALUES ('00000000-0000-7000-8000-000000000001', 'ana@example.com', 'hash',
                    'Ana', '+54 351 1', 'en', '2027-01-01T10:00:00Z', '2027-01-01T09:00:00Z');
                INSERT INTO user_token VALUES ('00000000-0000-7000-8000-000000000002',
                    '00000000-0000-7000-8000-000000000001', 'RESET_PASSWORD', 'token-hash',
                    '2027-01-02T10:00:00Z', '2027-01-02T09:00:00Z', '2027-01-01T09:00:00Z');
                INSERT INTO club VALUES ('00000000-0000-7000-8000-000000000003', 'club-a', 'Club A', 'About',
                    'Street 1', 'Salta', '+54 387 1', 'America/Argentina/Salta', 'USD', false, 40, 15, 48, 9, 21,
                    true, 7, 20, '2027-02-01T00:00:00Z', '2027-01-01T09:00:00Z');
                INSERT INTO club_member VALUES ('00000000-0000-7000-8000-000000000003',
                    '00000000-0000-7000-8000-000000000001', 'STAFF', '2027-01-01T09:00:00Z');
                INSERT INTO court VALUES ('00000000-0000-7000-8000-000000000004',
                    '00000000-0000-7000-8000-000000000003', 'Cancha 1', 'FOOTBALL_5', true, 120, false, 3);
                INSERT INTO opening_hours VALUES ('00000000-0000-7000-8000-000000000003', 5, 540, 1530);
                INSERT INTO price_rule VALUES ('00000000-0000-7000-8000-000000000005',
                    '00000000-0000-7000-8000-000000000003', '00000000-0000-7000-8000-000000000004', 'Night',
                    '{5,6}', 1080, 1530, 3200000, 10);
                INSERT INTO booking_series VALUES ('00000000-0000-7000-8000-000000000006',
                    '00000000-0000-7000-8000-000000000003', '00000000-0000-7000-8000-000000000004', 2, 1140, 1230,
                    '2027-01-05', '2027-03-30', 'Team', '+54 351 2', '2027-01-03T09:00:00Z',
                    '2027-01-01T09:00:00Z');
                INSERT INTO booking VALUES ('00000000-0000-7000-8000-000000000007', 'ABCDEFGH',
                    '00000000-0000-7000-8000-000000000003', '00000000-0000-7000-8000-000000000004',
                    '00000000-0000-7000-8000-000000000006', '00000000-0000-7000-8000-000000000001', 'ONLINE',
                    'CANCELLED', '2027-01-10T22:00:00Z', '2027-01-10T23:30:00Z', 'Ana', 'ana@example.com',
                    '+54 351 1', 'en', 3200000, 960000, '2027-01-10T23:00:00Z', '2027-01-08T15:10:00Z',
                    '00000000-0000-7000-8000-000000000008', 'A note', '2027-01-09T10:00:00Z', 'CUSTOMER',
                    '2027-01-08T15:00:00Z', '2027-01-09T10:00:00Z', 0, '2027-01-09T22:00:00Z');
                INSERT INTO payment VALUES ('00000000-0000-7000-8000-000000000009',
                    '00000000-0000-7000-8000-000000000007', 'MERCADO_PAGO', 'order-1', 'REFUNDED', 960000, 'USD',
                    '/dev/checkout/order-1', '2027-01-08T15:05:00Z', '2027-01-08T15:06:00Z',
                    '2027-01-08T15:00:00Z', '2027-01-09T10:00:00Z', 0, '00000000-0000-7000-8000-000000000003');
                INSERT INTO refund VALUES ('00000000-0000-7000-8000-00000000000a',
                    '00000000-0000-7000-8000-000000000009', 960000, 'CUSTOMER_CANCELLED', 'FAILED', 3,
                    '2027-01-09T11:00:00Z', 'timeout', '2027-01-09T10:00:00Z', '2027-01-09T12:00:00Z');
                INSERT INTO payment_webhook_event VALUES ('00000000-0000-7000-8000-00000000000b', 'MERCADO_PAGO',
                    'order-1', 'order.processed', '{"data": {"id": "order-1"}, "list": [1, 2]}',
                    '2027-01-08T15:05:00Z', '2027-01-08T15:05:01Z', 'none');
                INSERT INTO outbox_message VALUES ('00000000-0000-7000-8000-00000000000c', 'booking-confirmed',
                    'ana@example.com', 'en', '{"bookingId": "x", "cents": 960000}', 'booking-confirmed:x',
                    '2027-01-08T15:00:00Z', 2, 'DEAD', 'refused', '2027-01-08T15:00:00Z', '2027-01-08T16:00:00Z');
                INSERT INTO favorite_club VALUES ('00000000-0000-7000-8000-000000000001',
                    '00000000-0000-7000-8000-000000000003', '2027-01-01T09:00:00Z');
                INSERT INTO slot_alert VALUES ('00000000-0000-7000-8000-00000000000d',
                    '00000000-0000-7000-8000-000000000001', '00000000-0000-7000-8000-000000000003',
                    '00000000-0000-7000-8000-000000000004', '2027-01-10T22:00:00Z', '2027-01-09T09:00:00Z',
                    '2027-01-08T09:00:00Z');
                INSERT INTO audit_log VALUES ('00000000-0000-7000-8000-00000000000e',
                    '00000000-0000-7000-8000-000000000003', '00000000-0000-7000-8000-000000000001',
                    'price-rule.created', 'price-rule', '00000000-0000-7000-8000-000000000005',
                    '{"priceCents": 3200000}', '2027-01-08T15:00:00Z');
                """).update();
    }
}
