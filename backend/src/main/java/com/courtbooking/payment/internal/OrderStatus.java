package com.courtbooking.payment.internal;

/** The state of an order, whatever words the provider uses for it (spec 04). */
public enum OrderStatus {
    /** Not paid and not finished: created, waiting for the payer or processing. */
    PENDING,
    /** Paid and accredited. */
    PAID,
    FAILED,
    EXPIRED,
    REFUNDED,
    CHARGED_BACK,
    /** A state this application does not know; nothing changes. */
    UNKNOWN
}
