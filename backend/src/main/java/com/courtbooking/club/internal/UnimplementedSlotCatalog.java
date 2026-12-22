package com.courtbooking.club.internal;

import com.courtbooking.club.PricedSlot;
import com.courtbooking.club.SlotCatalog;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.OptionalLong;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
class UnimplementedSlotCatalog implements SlotCatalog {

    @Override
    public boolean isOpen(UUID clubId, LocalDate date) {
        throw new UnsupportedOperationException("SlotCatalog.isOpen is not implemented yet");
    }

    @Override
    public List<PricedSlot> slots(UUID clubId, LocalDate date) {
        throw new UnsupportedOperationException("SlotCatalog.slots is not implemented yet");
    }

    @Override
    public OptionalLong price(UUID courtId, Instant startsAt, Instant endsAt) {
        throw new UnsupportedOperationException("SlotCatalog.price is not implemented yet");
    }

    @Override
    public long openMinutes(UUID clubId, LocalDate date) {
        throw new UnsupportedOperationException("SlotCatalog.openMinutes is not implemented yet");
    }
}
