package com.courtbooking.club.internal;

import com.courtbooking.api.ClubsApi;
import com.courtbooking.api.model.BookingPolicy;
import com.courtbooking.api.model.ClubDetail;
import com.courtbooking.api.model.ClubSummary;
import com.courtbooking.api.model.Court;
import com.courtbooking.api.model.OpeningHours;
import com.courtbooking.api.model.Sport;
import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.club.Policy;
import java.util.List;
import org.jspecify.annotations.Nullable;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** The public operations of the {@code clubs} tag. It maps and delegates, nothing else. */
@RestController
class ClubsController implements ClubsApi {

    private final PublicClubs publicClubs;

    ClubsController(PublicClubs publicClubs) {
        this.publicClubs = publicClubs;
    }

    @Override
    public ResponseEntity<List<ClubSummary>> listClubs(@Nullable String city, @Nullable Sport sport) {
        return ResponseEntity.ok(publicClubs.list(city, sport).stream().map(ClubsController::toSummary).toList());
    }

    @Override
    public ResponseEntity<ClubDetail> getClub(String slug) {
        return ResponseEntity.ok(toDetail(publicClubs.page(slug)));
    }

    private static ClubSummary toSummary(ClubListing listing) {
        ClubInfo club = listing.club();
        return new ClubSummary(club.id(), club.slug(), club.name(), club.city(), listing.sports(),
                listing.fromPriceCents());
    }

    private static ClubDetail toDetail(ClubPage page) {
        ClubInfo club = page.club();
        return new ClubDetail(club.id(), club.slug(), club.name(), page.description(), club.address(), club.city(),
                club.phone(), club.zone().getId(), club.currency(),
                page.courts().stream().map(ClubsController::toCourt).toList(),
                page.openingHours().stream().map(ClubsController::toOpeningHours).toList(),
                toPolicy(club.policy()));
    }

    private static Court toCourt(CourtInfo court) {
        return new Court(court.id(), court.name(), court.sport(), court.indoor(),
                Court.SlotMinutesEnum.fromValue(court.slotMinutes()));
    }

    private static OpeningHours toOpeningHours(OpeningHoursEntity hours) {
        return new OpeningHours(hours.getId().weekday(), hours.getOpensMinute(), hours.getClosesMinute());
    }

    private static BookingPolicy toPolicy(Policy policy) {
        return new BookingPolicy(policy.depositPercent(), policy.holdMinutes(), policy.cancellationDeadlineHours(),
                policy.guestBookingWindowDays(), policy.memberBookingWindowDays(), policy.loyaltyEnabled(),
                policy.loyaltyMinCompleted(), policy.loyaltyDepositPercent());
    }
}
