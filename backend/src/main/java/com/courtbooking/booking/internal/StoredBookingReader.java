package com.courtbooking.booking.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.booking.BookingReader;
import com.courtbooking.booking.BookingView;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.shared.ApiException;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Transactional(readOnly = true)
class StoredBookingReader implements BookingReader {

    private final BookingStore store;
    private final ClubDirectory directory;
    private final ManageTokens tokens;

    StoredBookingReader(BookingStore store, ClubDirectory directory, ManageTokens tokens) {
        this.store = store;
        this.directory = directory;
        this.tokens = tokens;
    }

    @Override
    public BookingView get(UUID bookingId) {
        BookingRow booking = row(bookingId);
        return new BookingView(booking.id(), booking.reference(), booking.clubId(), booking.courtId(),
                Optional.ofNullable(booking.userId()), booking.kind(), booking.status(), booking.startsAt(),
                booking.endsAt(), booking.customerName(), booking.customerEmail(), booking.customerPhone(),
                booking.locale(), booking.priceCents(), booking.depositCents(),
                BookingPolicies.refundableUntil(booking, directory.byId(booking.clubId())),
                Optional.ofNullable(booking.cancelledBy()));
    }

    @Override
    public String manageLink(UUID bookingId) {
        BookingRow booking = row(bookingId);
        return tokens.link(booking.reference(), booking.id());
    }

    private BookingRow row(UUID bookingId) {
        return store.find(bookingId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }
}
