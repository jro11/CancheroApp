package com.courtbooking.shared;

import java.util.UUID;

/**
 * Every write that occupies a court takes this lock first, so those writes happen one
 * after another. The database constraint {@code booking_no_overlap} is the guarantee;
 * this lock is what makes clean-up, check and insert safe to do together.
 */
public interface CourtLock {

    /**
     * Locks the court until the current transaction ends. Needs a transaction. An
     * unknown court is {@code NOT_FOUND}.
     *
     * <p>The court must already be in the database: the lock is taken with SQL, which
     * does not flush JPA. A court persisted in the same transaction has to be flushed
     * first.
     */
    void acquire(UUID courtId);
}
