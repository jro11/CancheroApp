package com.courtbooking.booking.internal;

import com.courtbooking.api.AvailabilityApi;
import com.courtbooking.api.model.Court;
import com.courtbooking.api.model.CourtAvailability;
import com.courtbooking.api.model.DayAvailability;
import com.courtbooking.api.model.Slot;
import java.time.LocalDate;
import java.time.ZoneOffset;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

@RestController
class AvailabilityController implements AvailabilityApi {

    private final Availability availability;

    AvailabilityController(Availability availability) {
        this.availability = availability;
    }

    @Override
    public ResponseEntity<DayAvailability> getAvailability(String slug, LocalDate date) {
        Availability.Day day = availability.of(slug, date);
        return ResponseEntity.ok(new DayAvailability(day.date(), day.open(), day.lastBookableDate(),
                day.courts().stream().map(AvailabilityController::toCourt).toList()));
    }

    private static CourtAvailability toCourt(Availability.CourtDay day) {
        Court court = ApiModels.court(day.court());
        return new CourtAvailability(court, day.slots().stream()
                .map(slot -> new Slot(slot.startsAt().atOffset(ZoneOffset.UTC),
                        slot.endsAt().atOffset(ZoneOffset.UTC), slot.status(), slot.priceCents(), slot.depositCents()))
                .toList());
    }
}
