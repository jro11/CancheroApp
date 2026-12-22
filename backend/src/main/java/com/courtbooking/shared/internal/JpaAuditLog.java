package com.courtbooking.shared.internal;

import com.courtbooking.shared.AuditLog;
import com.courtbooking.shared.Ids;
import com.courtbooking.shared.SignedInUser;
import jakarta.persistence.EntityManager;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class JpaAuditLog implements AuditLog {

    private final EntityManager entityManager;
    private final SignedInUser signedInUser;
    private final Clock clock;

    JpaAuditLog(EntityManager entityManager, SignedInUser signedInUser, Clock clock) {
        this.entityManager = entityManager;
        this.signedInUser = signedInUser;
        this.clock = clock;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(UUID clubId, String action, String entityType, UUID entityId, Map<String, ?> data) {
        entityManager.persist(new AuditLogEntity(Ids.next(), clubId, signedInUser.id().orElse(null), action,
                entityType, entityId, new LinkedHashMap<>(data), clock.instant()));
    }
}
