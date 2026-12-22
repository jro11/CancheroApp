package com.courtbooking.identity;

import java.util.List;
import java.util.UUID;

/** Who belongs to a club. Owns the table {@code club_member}. */
public interface ClubAccess {

    /**
     * The role of the signed-in user in the club. {@code NOT_FOUND} when they are not a
     * member, so a club does not reveal that it exists; {@code FORBIDDEN} when their role
     * is below the minimum.
     */
    ClubRole require(UUID clubId, ClubRole minimum);

    List<TeamMember> team(UUID clubId);

    List<TeamMember> team(UUID clubId, ClubRole role);

    /** {@code USER_NOT_FOUND}, or {@code CONFLICT} when already a member. */
    TeamMember add(UUID clubId, String email, ClubRole role);

    /**
     * {@code NOT_FOUND}, or {@code LAST_OWNER}: a club keeps at least one owner, also
     * when two owners are removed at the same time.
     */
    void remove(UUID clubId, UUID userId);
}
