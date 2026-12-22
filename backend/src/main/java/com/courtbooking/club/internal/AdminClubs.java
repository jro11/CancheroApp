package com.courtbooking.club.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.api.model.Sport;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.CourtInfo;
import com.courtbooking.club.Policy;
import com.courtbooking.identity.ClubAccess;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.AuditLog;
import com.courtbooking.shared.Ids;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Club administration operations (tag {@code admin-club}). */
@Service
class AdminClubs {

    record ClubUpdate(String name, @Nullable String description, String address, String city,
                      @Nullable String phone, Policy policy) {
    }

    record CourtCommand(String name, Sport sport, boolean indoor, int slotMinutes,
                        boolean active, int displayOrder) {
    }

    record OpeningHoursCommand(int weekday, int opensMinute, int closesMinute) {
    }

    record PriceRuleCommand(String name, @Nullable UUID courtId, Set<Integer> weekdays,
                            int startsMinute, int endsMinute, long priceCents, int priority) {
    }

    private final ClubAccess clubAccess;
    private final ClubDirectory directory;
    private final ClubRepository clubs;
    private final CourtRepository courts;
    private final OpeningHoursRepository openingHours;
    private final PriceRuleRepository priceRules;
    private final AuditLog auditLog;

    AdminClubs(ClubAccess clubAccess, ClubDirectory directory, ClubRepository clubs,
            CourtRepository courts, OpeningHoursRepository openingHours,
            PriceRuleRepository priceRules, AuditLog auditLog) {
        this.clubAccess = clubAccess;
        this.directory = directory;
        this.clubs = clubs;
        this.courts = courts;
        this.openingHours = openingHours;
        this.priceRules = priceRules;
        this.auditLog = auditLog;
    }

    @Transactional(readOnly = true)
    ClubPage getClub(UUID clubId) {
        clubAccess.require(clubId, ClubRole.STAFF);
        ClubEntity club = loadClub(clubId);
        return toPage(club);
    }

    @Transactional
    ClubPage updateClub(UUID clubId, ClubUpdate update) {
        clubAccess.require(clubId, ClubRole.OWNER);
        String name = requireTrimmed(update.name(), 2, 120);
        String address = requireTrimmed(update.address(), 2, 200);
        String city = requireTrimmed(update.city(), 2, 100);
        String description = normalizeOptional(update.description(), 1000);
        String phone = normalizeOptional(update.phone(), 30);
        validatePolicy(update.policy());

        ClubEntity club = loadClub(clubId);
        club.update(name, description, address, city, phone, update.policy());
        clubs.save(club);

        auditLog.record(clubId, "club.updated", "club", clubId, Map.of(
                "name", name,
                "city", city));
        return toPage(club);
    }

    @Transactional(readOnly = true)
    List<CourtInfo> listCourts(UUID clubId) {
        clubAccess.require(clubId, ClubRole.STAFF);
        return directory.courts(clubId, true);
    }

    @Transactional
    CourtInfo createCourt(UUID clubId, CourtCommand command) {
        clubAccess.require(clubId, ClubRole.OWNER);
        lockClub(clubId);
        String name = requireTrimmed(command.name(), 1, 60);
        if (courts.existsByClubIdAndName(clubId, name)) {
            throw new ApiException(ErrorCode.CONFLICT);
        }

        CourtEntity court = new CourtEntity(Ids.next(), clubId, name, command.sport(),
                command.indoor(), command.slotMinutes(), command.active(), command.displayOrder());
        courts.save(court);

        auditLog.record(clubId, "court.created", "court", court.getId(), Map.of(
                "name", name,
                "sport", command.sport().getValue(),
                "active", command.active()));
        return court.toInfo();
    }

    @Transactional
    CourtInfo updateCourt(UUID clubId, UUID courtId, CourtCommand command) {
        clubAccess.require(clubId, ClubRole.OWNER);
        lockClub(clubId);
        String name = requireTrimmed(command.name(), 1, 60);
        CourtEntity court = courts.findByIdAndClubId(courtId, clubId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (courts.existsByClubIdAndNameAndIdNot(clubId, name, courtId)) {
            throw new ApiException(ErrorCode.CONFLICT);
        }

        court.update(name, command.sport(), command.indoor(), command.slotMinutes(),
                command.active(), command.displayOrder());
        courts.save(court);

        auditLog.record(clubId, "court.updated", "court", court.getId(), Map.of(
                "name", name,
                "sport", command.sport().getValue(),
                "active", command.active()));
        return court.toInfo();
    }

    @Transactional
    List<OpeningHoursEntity> replaceOpeningHours(UUID clubId, List<OpeningHoursCommand> commands) {
        clubAccess.require(clubId, ClubRole.OWNER);
        lockClub(clubId);
        Set<Integer> seenWeekdays = new HashSet<>();
        for (OpeningHoursCommand item : commands) {
            if (item == null
                    || item.weekday() < 1 || item.weekday() > 7
                    || item.opensMinute() < 0 || item.opensMinute() > 1439
                    || item.closesMinute() < 1 || item.closesMinute() > 1800
                    || item.closesMinute() <= item.opensMinute()
                    || !seenWeekdays.add(item.weekday())) {
                throw new ApiException(ErrorCode.VALIDATION_FAILED);
            }
        }

        openingHours.deleteByIdClubId(clubId);
        openingHours.flush();

        List<OpeningHoursEntity> entities = commands.stream()
                .sorted(Comparator.comparingInt(OpeningHoursCommand::weekday))
                .map(item -> new OpeningHoursEntity(clubId, item.weekday(), item.opensMinute(), item.closesMinute()))
                .toList();
        openingHours.saveAll(entities);

        auditLog.record(clubId, "opening_hours.replaced", "club", clubId, Map.of("days", entities.size()));
        return entities;
    }

    @Transactional(readOnly = true)
    List<PriceRuleEntity> listPriceRules(UUID clubId) {
        clubAccess.require(clubId, ClubRole.STAFF);
        return priceRules.findByClubIdOrderByPriorityDescIdAsc(clubId);
    }

    @Transactional
    PriceRuleEntity createPriceRule(UUID clubId, PriceRuleCommand command) {
        clubAccess.require(clubId, ClubRole.OWNER);
        String name = validatePriceRule(clubId, command);
        Short[] weekdays = sortedWeekdays(command.weekdays());

        PriceRuleEntity rule = new PriceRuleEntity(Ids.next(), clubId, command.courtId(), name,
                weekdays, command.startsMinute(), command.endsMinute(), command.priceCents(), command.priority());
        priceRules.save(rule);

        auditLog.record(clubId, "price_rule.created", "price_rule", rule.getId(), Map.of(
                "name", name,
                "priceCents", command.priceCents()));
        return rule;
    }

    @Transactional
    PriceRuleEntity updatePriceRule(UUID clubId, UUID ruleId, PriceRuleCommand command) {
        clubAccess.require(clubId, ClubRole.OWNER);
        PriceRuleEntity rule = priceRules.findByIdAndClubId(ruleId, clubId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        String name = validatePriceRule(clubId, command);
        Short[] weekdays = sortedWeekdays(command.weekdays());

        rule.update(command.courtId(), name, weekdays, command.startsMinute(), command.endsMinute(),
                command.priceCents(), command.priority());
        priceRules.save(rule);

        auditLog.record(clubId, "price_rule.updated", "price_rule", rule.getId(), Map.of(
                "name", name,
                "priceCents", command.priceCents()));
        return rule;
    }

    @Transactional
    void deletePriceRule(UUID clubId, UUID ruleId) {
        clubAccess.require(clubId, ClubRole.OWNER);
        PriceRuleEntity rule = priceRules.findByIdAndClubId(ruleId, clubId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        priceRules.delete(rule);

        auditLog.record(clubId, "price_rule.deleted", "price_rule", rule.getId(), Map.of(
                "name", rule.getName()));
    }

    @Transactional(readOnly = true)
    List<TeamMember> listMembers(UUID clubId) {
        clubAccess.require(clubId, ClubRole.OWNER);
        return clubAccess.team(clubId);
    }

    @Transactional
    TeamMember addMember(UUID clubId, String email, ClubRole role) {
        clubAccess.require(clubId, ClubRole.OWNER);
        TeamMember added = clubAccess.add(clubId, email, role);
        auditLog.record(clubId, "member.added", "club_member", added.userId(), Map.of(
                "role", added.role().name()));
        return added;
    }

    @Transactional
    void removeMember(UUID clubId, UUID userId) {
        clubAccess.require(clubId, ClubRole.OWNER);
        clubAccess.remove(clubId, userId);
        auditLog.record(clubId, "member.removed", "club_member", userId, Map.of(
                "userId", userId.toString()));
    }

    private ClubEntity loadClub(UUID clubId) {
        return clubs.findById(clubId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private void lockClub(UUID clubId) {
        clubs.lockById(clubId).orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
    }

    private ClubPage toPage(ClubEntity club) {
        return new ClubPage(club.toInfo(), club.getDescription(),
                directory.courts(club.getId(), false),
                openingHours.findByIdClubIdOrderByIdWeekday(club.getId()));
    }

    private String validatePriceRule(UUID clubId, PriceRuleCommand command) {
        String name = requireTrimmed(command.name(), 1, 60);
        if (command.weekdays().isEmpty()
                || command.weekdays().stream().anyMatch(day -> day == null || day < 1 || day > 7)
                || command.startsMinute() < 0 || command.startsMinute() > 1439
                || command.endsMinute() < 1 || command.endsMinute() > 1800
                || command.endsMinute() <= command.startsMinute()
                || command.priceCents() <= 0
                || command.priority() < 0 || command.priority() > 100) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        if (command.courtId() != null && !courts.existsByIdAndClubId(command.courtId(), clubId)) {
            throw new ApiException(ErrorCode.NOT_FOUND);
        }
        return name;
    }

    private static void validatePolicy(Policy policy) {
        boolean valid = inRange(policy.depositPercent(), 1, 100)
                && inRange(policy.holdMinutes(), 5, 30)
                && inRange(policy.cancellationDeadlineHours(), 0, 168)
                && inRange(policy.guestBookingWindowDays(), 1, 60)
                && inRange(policy.memberBookingWindowDays(), 1, 90)
                && inRange(policy.loyaltyMinCompleted(), 1, 100)
                && inRange(policy.loyaltyDepositPercent(), 1, 100)
                && policy.memberBookingWindowDays() >= policy.guestBookingWindowDays()
                && policy.loyaltyDepositPercent() <= policy.depositPercent();
        if (!valid) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
    }

    private static boolean inRange(int value, int min, int max) {
        return value >= min && value <= max;
    }

    private static String requireTrimmed(String value, int min, int max) {
        String trimmed = value.trim();
        if (trimmed.length() < min || trimmed.length() > max) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        return trimmed;
    }

    private static @Nullable String normalizeOptional(@Nullable String value, int max) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > max) {
            throw new ApiException(ErrorCode.VALIDATION_FAILED);
        }
        return trimmed;
    }

    private static Short[] sortedWeekdays(Set<Integer> weekdays) {
        Short[] sorted = weekdays.stream()
                .map(Integer::shortValue)
                .toArray(Short[]::new);
        Arrays.sort(sorted);
        return sorted;
    }
}
