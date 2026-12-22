package com.courtbooking.payment.internal;

import com.courtbooking.payment.Checkout;
import com.courtbooking.payment.CheckoutDetails;
import com.courtbooking.payment.NewPayment;
import com.courtbooking.payment.PaymentView;
import com.courtbooking.payment.Payments;
import com.courtbooking.payment.RefundReason;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class UnimplementedPayments implements Payments {

    @Override
    public UUID open(NewPayment payment) {
        throw new UnsupportedOperationException("Payments.open is not implemented yet");
    }

    @Override
    public Checkout checkout(UUID paymentId, CheckoutDetails details) {
        throw new UnsupportedOperationException("Payments.checkout is not implemented yet");
    }

    @Override
    public Optional<PaymentView> ofBooking(UUID bookingId) {
        throw new UnsupportedOperationException("Payments.ofBooking is not implemented yet");
    }

    @Override
    public void requestFullRefund(UUID bookingId, RefundReason reason) {
        throw new UnsupportedOperationException("Payments.requestFullRefund is not implemented yet");
    }

    @Override
    public void checkIfStale(UUID bookingId) {
        throw new UnsupportedOperationException("Payments.checkIfStale is not implemented yet");
    }
}
