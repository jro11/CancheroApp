package com.courtbooking.identity.internal;

import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ClubMemberRepository extends JpaRepository<ClubMemberEntity, ClubMemberId> {

    @Query("""
            select new com.courtbooking.identity.TeamMember(u.id, u.email, u.fullName, u.locale, m.role)
            from ClubMemberEntity m join AppUserEntity u on u.id = m.id.userId
            where m.id.clubId = :clubId and m.role in :roles
            order by u.fullName, u.email
            """)
    List<TeamMember> findTeam(UUID clubId, Collection<ClubRole> roles);

    /** Returns 0 when the user is already a member. */
    @Modifying
    @Query(nativeQuery = true, value = """
            INSERT INTO club_member (club_id, user_id, role, created_at)
            VALUES (:clubId, :userId, :role, :createdAt)
            ON CONFLICT (club_id, user_id) DO NOTHING
            """)
    int insertIfAbsent(UUID clubId, UUID userId, String role, Instant createdAt);

    /** Locks the owners of the club until the transaction ends. */
    @Query(nativeQuery = true, value = """
            SELECT user_id FROM club_member
            WHERE club_id = :clubId AND role = 'OWNER'
            ORDER BY user_id
            FOR UPDATE
            """)
    List<UUID> lockOwners(UUID clubId);

    @Modifying(clearAutomatically = true)
    @Query("delete from ClubMemberEntity m where m.id.clubId = :clubId and m.id.userId = :userId")
    int remove(UUID clubId, UUID userId);
}
