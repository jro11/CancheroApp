package com.courtbooking.payment.internal;

import java.util.UUID;

/** A refund claimed by this process, with what is needed to send it. */
record DueRefund(UUID id, UUID paymentId, UUID bookingId, UUID clubId, String providerOrderId, long amountCents,
                 int attempts) {
}
