package com.courtbooking.shared.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.CourtLock;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class JdbcCourtLock implements CourtLock {

    private final JdbcClient jdbc;

    JdbcCourtLock(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void acquire(UUID courtId) {
        // NO KEY UPDATE, not UPDATE: rows that only reference the court can still be inserted.
        jdbc.sql("SELECT id FROM court WHERE id = :id FOR NO KEY UPDATE")
                .param("id", courtId)
                .query(UUID.class)
                .optional()
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
