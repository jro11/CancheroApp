package com.courtbooking.shared;

import java.util.Map;
import java.util.UUID;

/** Who changed what in a club. The actor is the {@link SignedInUser}. */
public interface AuditLog {

    /** Needs the transaction of the change it records, so both are saved or neither. */
    void record(UUID clubId, String action, String entityType, UUID entityId, Map<String, ?> data);
}
