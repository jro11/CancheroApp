package com.courtbooking.club.internal;

import com.courtbooking.api.model.Sport;
import com.courtbooking.club.ClubDirectory;
import com.courtbooking.club.ClubInfo;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.jspecify.annotations.Nullable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** What anyone may read about clubs. */
@Service
@Transactional(readOnly = true)
class PublicClubs {

    private final ClubDirectory directory;
    private final ClubRepository clubs;
    private final CourtRepository courts;
    private final OpeningHoursRepository openingHours;
    private final PriceRuleRepository priceRules;

    PublicClubs(ClubDirectory directory, ClubRepository clubs, CourtRepository courts,
            OpeningHoursRepository openingHours, PriceRuleRepository priceRules) {
        this.directory = directory;
        this.clubs = clubs;
        this.courts = courts;
        this.openingHours = openingHours;
        this.priceRules = priceRules;
    }

    /** Both filters are optional. The number of queries does not depend on the number of clubs. */
    List<ClubListing> list(@Nullable String city, @Nullable Sport sport) {
        List<ClubInfo> found = clubs.findByActiveTrueAndDemoExpiresAtIsNullOrderByNameAscSlugAsc().stream()
                .map(ClubEntity::toInfo)
                .filter(club -> city == null || club.city().equalsIgnoreCase(city))
                .toList();
        List<UUID> ids = found.stream().map(ClubInfo::id).toList();
        Map<UUID, List<CourtEntity>> courtsByClub = courts.findByClubIdInAndActiveTrue(ids).stream()
                .collect(Collectors.groupingBy(CourtEntity::getClubId));
        Map<UUID, List<PriceRuleEntity>> rulesByClub = priceRules.findByClubIdIn(ids).stream()
                .collect(Collectors.groupingBy(PriceRuleEntity::getClubId));

        return found.stream()
                .map(club -> listing(club, courtsByClub.getOrDefault(club.id(), List.of()),
                        rulesByClub.getOrDefault(club.id(), List.of())))
                .filter(listing -> sport == null || listing.sports().contains(sport))
                .toList();
    }

    ClubPage page(String slug) {
        ClubInfo club = directory.bySlug(slug);
        String description = clubs.findById(club.id()).map(ClubEntity::getDescription).orElse(null);
        return new ClubPage(club, description, directory.courts(club.id(), false),
                openingHours.findByIdClubIdOrderByIdWeekday(club.id()));
    }

    private static ClubListing listing(ClubInfo club, List<CourtEntity> courts, List<PriceRuleEntity> rules) {
        List<Sport> sports = courts.stream().map(CourtEntity::getSport).distinct().sorted().toList();
        Set<UUID> courtIds = courts.stream().map(CourtEntity::getId).collect(Collectors.toSet());
        // The cheapest rule that applies to a court players can book.
        Long fromPriceCents = rules.stream()
                .filter(rule -> rule.getCourtId() == null ? !courtIds.isEmpty() : courtIds.contains(rule.getCourtId()))
                .map(PriceRuleEntity::getPriceCents)
                .min(Long::compare)
                .orElse(null);
        return new ClubListing(club, sports, fromPriceCents);
    }
}
