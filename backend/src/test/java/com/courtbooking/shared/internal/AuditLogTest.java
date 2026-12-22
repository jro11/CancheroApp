package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.shared.AuditLog;
import com.courtbooking.testing.IntegrationTest;
import java.time.OffsetDateTime;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

class AuditLogTest extends IntegrationTest {

    @Autowired
    private AuditLog auditLog;

    @Autowired
    private TransactionTemplate transaction;

    @Test
    void savesWhoChangedWhatAndWhen() {
        UUID club = data.club().insert();
        UUID owner = data.user("owner@example.com");
        UUID rule = UUID.randomUUID();
        signIn(owner);

        transaction.executeWithoutResult(status ->
                auditLog.record(club, "price-rule.updated", "price-rule", rule, Map.of("priceCents", 3_200_000)));

        Map<String, Object> row = jdbc.sql("""
                        SELECT club_id, actor_user_id, action, entity_type, entity_id,
                               data ->> 'priceCents' AS price
                        FROM audit_log
                        """)
                .query()
                .singleRow();
        assertThat(row).containsEntry("club_id", club)
                .containsEntry("actor_user_id", owner)
                .containsEntry("action", "price-rule.updated")
                .containsEntry("entity_type", "price-rule")
                .containsEntry("entity_id", rule)
                .containsEntry("price", "3200000");
        assertThat(jdbc.sql("SELECT created_at FROM audit_log").query(OffsetDateTime.class).single().toInstant())
                .isEqualTo(clock.instant());
    }

    @Test
    void hasNoActorWhenAGuestCausesTheChange() {
        UUID club = data.club().insert();
        SecurityContextHolder.getContext().setAuthentication(new AnonymousAuthenticationToken(
                "key", "anonymousUser", AuthorityUtils.createAuthorityList("ROLE_ANONYMOUS")));

        transaction.executeWithoutResult(status ->
                auditLog.record(club, "booking.created", "booking", UUID.randomUUID(), Map.of()));

        assertThat(jdbc.sql("SELECT count(*) FROM audit_log WHERE actor_user_id IS NULL").query(Long.class).single())
                .isOne();
    }

    @Test
    void isSavedOnlyIfTheChangeIsSaved() {
        UUID club = data.club().insert();

        transaction.executeWithoutResult(status -> {
            auditLog.record(club, "court.created", "court", UUID.randomUUID(), Map.of());
            status.setRollbackOnly();
        });

        assertThat(count("audit_log")).isZero();
    }

    @Test
    void needsTheTransactionOfTheChange() {
        assertThatThrownBy(() ->
                auditLog.record(UUID.randomUUID(), "court.created", "court", UUID.randomUUID(), Map.of()))
                .isInstanceOf(IllegalTransactionStateException.class);
    }
}
