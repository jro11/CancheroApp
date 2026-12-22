package com.courtbooking.club.internal;

import com.courtbooking.api.AdminClubApi;
import com.courtbooking.api.model.AdminCourt;
import com.courtbooking.api.model.BookingPolicy;
import com.courtbooking.api.model.ClubDetail;
import com.courtbooking.api.model.Court;
import com.courtbooking.api.model.CourtInput;
import com.courtbooking.api.model.Member;
import com.courtbooking.api.model.MemberInput;
import com.courtbooking.api.model.OpeningHours;
import com.courtbooking.api.model.PriceRule;
import com.courtbooking.api.model.PriceRuleInput;
import com.courtbooking.api.model.UpdateClubRequest;
import com.courtbooking.club.ClubInfo;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.club.Policy;
import com.courtbooking.club.internal.AdminClubs.ClubUpdate;
import com.courtbooking.club.internal.AdminClubs.CourtCommand;
import com.courtbooking.club.internal.AdminClubs.OpeningHoursCommand;
import com.courtbooking.club.internal.AdminClubs.PriceRuleCommand;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.RestController;

/** The operations of the {@code admin-club} tag. It maps and delegates, nothing else. */
@RestController
class AdminClubController implements AdminClubApi {

    private final AdminClubs adminClubs;

    AdminClubController(AdminClubs adminClubs) {
        this.adminClubs = adminClubs;
    }

    @Override
    public ResponseEntity<ClubDetail> adminGetClub(UUID clubId) {
        return ResponseEntity.ok(toDetail(adminClubs.getClub(clubId)));
    }

    @Override
    public ResponseEntity<ClubDetail> adminUpdateClub(UUID clubId, UpdateClubRequest request) {
        BookingPolicy policy = request.getPolicy();
        ClubUpdate update = new ClubUpdate(
                request.getName(),
                request.getDescription(),
                request.getAddress(),
                request.getCity(),
                request.getPhone(),
                new Policy(
                        policy.getDepositPercent(),
                        policy.getHoldMinutes(),
                        policy.getCancellationDeadlineHours(),
                        policy.getGuestBookingWindowDays(),
                        policy.getMemberBookingWindowDays(),
                        policy.getLoyaltyEnabled(),
                        policy.getLoyaltyMinCompleted(),
                        policy.getLoyaltyDepositPercent()));
        return ResponseEntity.ok(toDetail(adminClubs.updateClub(clubId, update)));
    }

    @Override
    public ResponseEntity<List<AdminCourt>> adminListCourts(UUID clubId) {
        return ResponseEntity.ok(adminClubs.listCourts(clubId).stream()
                .map(AdminClubController::toAdminCourt)
                .toList());
    }

    @Override
    public ResponseEntity<AdminCourt> adminCreateCourt(UUID clubId, CourtInput input) {
        CourtInfo created = adminClubs.createCourt(clubId, toCourtCommand(input));
        return ResponseEntity.status(HttpStatus.CREATED).body(toAdminCourt(created));
    }

    @Override
    public ResponseEntity<AdminCourt> adminUpdateCourt(UUID clubId, UUID courtId, CourtInput input) {
        CourtInfo updated = adminClubs.updateCourt(clubId, courtId, toCourtCommand(input));
        return ResponseEntity.ok(toAdminCourt(updated));
    }

    @Override
    public ResponseEntity<List<OpeningHours>> adminReplaceOpeningHours(UUID clubId, List<OpeningHours> openingHours) {
        List<OpeningHoursCommand> commands = openingHours.stream()
                .map(item -> item == null ? null
                        : new OpeningHoursCommand(item.getWeekday(), item.getOpensMinute(), item.getClosesMinute()))
                .toList();
        return ResponseEntity.ok(adminClubs.replaceOpeningHours(clubId, commands).stream()
                .map(AdminClubController::toOpeningHours)
                .toList());
    }

    @Override
    public ResponseEntity<List<PriceRule>> adminListPriceRules(UUID clubId) {
        return ResponseEntity.ok(adminClubs.listPriceRules(clubId).stream()
                .map(AdminClubController::toPriceRule)
                .toList());
    }

    @Override
    public ResponseEntity<PriceRule> adminCreatePriceRule(UUID clubId, PriceRuleInput input) {
        PriceRuleEntity created = adminClubs.createPriceRule(clubId, toPriceRuleCommand(input));
        return ResponseEntity.status(HttpStatus.CREATED).body(toPriceRule(created));
    }

    @Override
    public ResponseEntity<PriceRule> adminUpdatePriceRule(UUID clubId, UUID ruleId, PriceRuleInput input) {
        PriceRuleEntity updated = adminClubs.updatePriceRule(clubId, ruleId, toPriceRuleCommand(input));
        return ResponseEntity.ok(toPriceRule(updated));
    }

    @Override
    public ResponseEntity<Void> adminDeletePriceRule(UUID clubId, UUID ruleId) {
        adminClubs.deletePriceRule(clubId, ruleId);
        return ResponseEntity.noContent().build();
    }

    @Override
    public ResponseEntity<List<Member>> adminListMembers(UUID clubId) {
        return ResponseEntity.ok(adminClubs.listMembers(clubId).stream()
                .map(AdminClubController::toMember)
                .toList());
    }

    @Override
    public ResponseEntity<Member> adminAddMember(UUID clubId, MemberInput input) {
        TeamMember added = adminClubs.addMember(clubId, input.getEmail(), toDomainRole(input.getRole()));
        return ResponseEntity.status(HttpStatus.CREATED).body(toMember(added));
    }

    @Override
    public ResponseEntity<Void> adminRemoveMember(UUID clubId, UUID userId) {
        adminClubs.removeMember(clubId, userId);
        return ResponseEntity.noContent().build();
    }

    private static CourtCommand toCourtCommand(CourtInput input) {
        return new CourtCommand(
                input.getName(),
                input.getSport(),
                input.getIndoor(),
                input.getSlotMinutes().getValue(),
                input.getActive(),
                input.getDisplayOrder());
    }

    private static PriceRuleCommand toPriceRuleCommand(PriceRuleInput input) {
        return new PriceRuleCommand(
                input.getName(),
                input.getCourtId(),
                input.getWeekdays(),
                input.getStartsMinute(),
                input.getEndsMinute(),
                input.getPriceCents(),
                input.getPriority());
    }

    private static ClubDetail toDetail(ClubPage page) {
        ClubInfo club = page.club();
        return new ClubDetail(club.id(), club.slug(), club.name(), page.description(), club.address(), club.city(),
                club.phone(), club.zone().getId(), club.currency(),
                page.courts().stream().map(AdminClubController::toCourt).toList(),
                page.openingHours().stream().map(AdminClubController::toOpeningHours).toList(),
                toPolicy(club.policy()));
    }

    private static Court toCourt(CourtInfo court) {
        return new Court(court.id(), court.name(), court.sport(), court.indoor(),
                Court.SlotMinutesEnum.fromValue(court.slotMinutes()));
    }

    private static AdminCourt toAdminCourt(CourtInfo court) {
        return new AdminCourt(court.id(), court.name(), court.sport(), court.indoor(),
                AdminCourt.SlotMinutesEnum.fromValue(court.slotMinutes()), court.active(), court.displayOrder());
    }

    private static OpeningHours toOpeningHours(OpeningHoursEntity hours) {
        return new OpeningHours(hours.getId().weekday(), hours.getOpensMinute(), hours.getClosesMinute());
    }

    private static BookingPolicy toPolicy(Policy policy) {
        return new BookingPolicy(policy.depositPercent(), policy.holdMinutes(), policy.cancellationDeadlineHours(),
                policy.guestBookingWindowDays(), policy.memberBookingWindowDays(), policy.loyaltyEnabled(),
                policy.loyaltyMinCompleted(), policy.loyaltyDepositPercent());
    }

    private static PriceRule toPriceRule(PriceRuleEntity rule) {
        List<Integer> weekdays = Arrays.stream(rule.getWeekdays()).map(Short::intValue).toList();
        return new PriceRule(rule.getId(), rule.getName(), rule.getCourtId(), weekdays,
                rule.getStartsMinute(), rule.getEndsMinute(), rule.getPriceCents(), rule.getPriority());
    }

    private static Member toMember(TeamMember member) {
        return new Member(member.userId(), member.email(), member.fullName(), toApiRole(member.role()));
    }

    private static ClubRole toDomainRole(com.courtbooking.api.model.ClubRole role) {
        return ClubRole.valueOf(role.getValue());
    }

    private static com.courtbooking.api.model.ClubRole toApiRole(ClubRole role) {
        return com.courtbooking.api.model.ClubRole.fromValue(role.name());
    }
}
