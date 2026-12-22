package com.courtbooking.identity.internal;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.identity.ClubAccess;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.SignedInUser;
import java.time.Clock;
import java.util.EnumSet;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
class JpaClubAccess implements ClubAccess {

    private final ClubMemberRepository members;
    private final AppUserRepository users;
    private final SignedInUser signedInUser;
    private final Clock clock;

    JpaClubAccess(ClubMemberRepository members, AppUserRepository users, SignedInUser signedInUser, Clock clock) {
        this.members = members;
        this.users = users;
        this.signedInUser = signedInUser;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public ClubRole require(UUID clubId, ClubRole minimum) {
        UUID userId = signedInUser.id().orElseThrow(() -> new ApiException(ErrorCode.UNAUTHENTICATED));
        ClubRole role = members.findById(new ClubMemberId(clubId, userId))
                .map(ClubMemberEntity::getRole)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        if (role.compareTo(minimum) < 0) {
            throw new ApiException(ErrorCode.FORBIDDEN);
        }
        return role;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamMember> team(UUID clubId) {
        return members.findTeam(clubId, EnumSet.allOf(ClubRole.class));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TeamMember> team(UUID clubId, ClubRole role) {
        return members.findTeam(clubId, EnumSet.of(role));
    }

    @Override
    public TeamMember add(UUID clubId, String email, ClubRole role) {
        AppUserEntity user = users.findByEmail(email.strip().toLowerCase(Locale.ROOT))
                .orElseThrow(() -> new ApiException(ErrorCode.USER_NOT_FOUND));
        if (members.insertIfAbsent(clubId, user.getId(), role.name(), clock.instant()) == 0) {
            throw new ApiException(ErrorCode.CONFLICT);
        }
        return new TeamMember(user.getId(), user.getEmail(), user.getFullName(), user.getLocale(), role);
    }

    @Override
    public void remove(UUID clubId, UUID userId) {
        // A second removal waits here, and then sees only the owners that are left.
        List<UUID> owners = members.lockOwners(clubId);
        if (owners.size() == 1 && owners.contains(userId)) {
            throw new ApiException(ErrorCode.LAST_OWNER);
        }
        // The entity is removed, not deleted by a query: a query would leave it cached, and
        // clearing the whole cache would throw away what the caller changed.
        ClubMemberEntity member = members.findAndLock(clubId, userId)
                .orElseThrow(() -> new ApiException(ErrorCode.NOT_FOUND));
        members.delete(member);
        members.flush();
    }
}
