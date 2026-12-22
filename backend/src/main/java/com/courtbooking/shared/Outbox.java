package com.courtbooking.shared;

/** Messages to send, saved together with the change that causes them. */
public interface Outbox {

    /**
     * Needs the transaction of the caller. A message whose {@code dedupeKey} was
     * already saved is ignored.
     */
    void enqueue(OutboxMessage message);
}
