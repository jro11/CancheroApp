package com.courtbooking.payment;

import com.courtbooking.api.model.PaymentStatus;
import java.util.Optional;
import org.jspecify.annotations.Nullable;

public record PaymentView(PaymentStatus status, long amountCents, @Nullable String checkoutUrl,
                          Optional<RefundView> refund) {
}
