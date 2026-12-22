package com.courtbooking.identity.internal;

import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

interface ClubMemberRepository extends JpaRepository<ClubMemberEntity, ClubMemberId> {

    List<ClubMemberEntity> findByIdUserId(UUID userId);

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

    /**
     * Locks the membership until the transaction ends. It reads the database even when
     * the member is already loaded, so it does not find one that was removed meanwhile.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select m from ClubMemberEntity m where m.id.clubId = :clubId and m.id.userId = :userId")
    Optional<ClubMemberEntity> findAndLock(UUID clubId, UUID userId);
}
