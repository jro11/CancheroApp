package com.courtbooking.identity.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.catchThrowableOfType;
import static org.awaitility.Awaitility.await;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.club.internal.ClubEntity;
import com.courtbooking.club.internal.CourtEntity;
import com.courtbooking.identity.ClubAccess;
import com.courtbooking.identity.ClubRole;
import com.courtbooking.identity.TeamMember;
import com.courtbooking.shared.ApiException;
import com.courtbooking.testing.IntegrationTest;
import jakarta.persistence.EntityManager;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionTemplate;

class ClubAccessTest extends IntegrationTest {

    @Autowired
    private ClubAccess clubAccess;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private EntityManager entityManager;

    private UUID club;
    private UUID otherClub;
    private UUID owner;
    private UUID staff;

    @BeforeEach
    void createTwoClubs() {
        club = data.club().insert();
        otherClub = data.club().insert();
        owner = data.user("olivia@example.com", "Olivia Owner");
        staff = data.user("sam@example.com", "Sam Staff");
        data.member(club, owner, ClubRole.OWNER);
        data.member(club, staff, ClubRole.STAFF);
    }

    @Test
    void anOwnerMayDoWhatStaffMayDo() {
        signIn(owner);

        assertThat(clubAccess.require(club, ClubRole.STAFF)).isEqualTo(ClubRole.OWNER);
        assertThat(clubAccess.require(club, ClubRole.OWNER)).isEqualTo(ClubRole.OWNER);
    }

    @Test
    void aRoleBelowTheMinimumIsForbidden() {
        signIn(staff);

        assertThat(clubAccess.require(club, ClubRole.STAFF)).isEqualTo(ClubRole.STAFF);
        assertThat(errorOf(() -> clubAccess.require(club, ClubRole.OWNER))).isEqualTo(ErrorCode.FORBIDDEN);
    }

    @Test
    void aClubTheUserDoesNotBelongToIsNotFound() {
        signIn(owner);

        assertThat(errorOf(() -> clubAccess.require(otherClub, ClubRole.STAFF))).isEqualTo(ErrorCode.NOT_FOUND);
        assertThat(errorOf(() -> clubAccess.require(UUID.randomUUID(), ClubRole.STAFF)))
                .isEqualTo(ErrorCode.NOT_FOUND);
    }

    @Test
    void nobodySignedInIsUnauthenticated() {
        assertThat(errorOf(() -> clubAccess.require(club, ClubRole.STAFF))).isEqualTo(ErrorCode.UNAUTHENTICATED);
    }

    @Test
    void listsTheTeamByName() {
        assertThat(clubAccess.team(club)).extracting(TeamMember::email)
                .containsExactly("olivia@example.com", "sam@example.com");
        assertThat(clubAccess.team(club, ClubRole.STAFF)).singleElement().satisfies(member -> {
            assertThat(member.userId()).isEqualTo(staff);
            assertThat(member.fullName()).isEqualTo("Sam Staff");
            assertThat(member.locale().getLanguage()).isEqualTo("es");
            assertThat(member.role()).isEqualTo(ClubRole.STAFF);
        });
        assertThat(clubAccess.team(otherClub)).isEmpty();
    }

    @Test
    void addsAnAccountFoundByItsEmailInAnyCase() {
        TeamMember added = clubAccess.add(otherClub, " Sam@Example.COM ", ClubRole.OWNER);

        assertThat(added.userId()).isEqualTo(staff);
        assertThat(clubAccess.team(otherClub)).containsExactly(added);
    }

    @Test
    void addingAnEmailWithoutAccountIsUserNotFound() {
        assertThat(errorOf(() -> clubAccess.add(club, "nobody@example.com", ClubRole.STAFF)))
                .isEqualTo(ErrorCode.USER_NOT_FOUND);
    }

    @Test
    void addingAMemberAgainIsAConflictAndKeepsTheRole() {
        assertThat(errorOf(() -> clubAccess.add(club, "sam@example.com", ClubRole.OWNER)))
                .isEqualTo(ErrorCode.CONFLICT);
        assertThat(clubAccess.team(club, ClubRole.OWNER)).extracting(TeamMember::userId).containsExactly(owner);
    }

    @Test
    void removesAMember() {
        clubAccess.remove(club, staff);

        assertThat(clubAccess.team(club)).extracting(TeamMember::userId).containsExactly(owner);
    }

    @Test
    void removingSomeoneWhoIsNotAMemberIsNotFound() {
        assertThat(errorOf(() -> clubAccess.remove(otherClub, owner))).isEqualTo(ErrorCode.NOT_FOUND);
        assertThat(errorOf(() -> clubAccess.remove(club, UUID.randomUUID()))).isEqualTo(ErrorCode.NOT_FOUND);
    }

    @Test
    void theOnlyOwnerCannotBeRemoved() {
        assertThat(errorOf(() -> clubAccess.remove(club, owner))).isEqualTo(ErrorCode.LAST_OWNER);
        assertThat(clubAccess.team(club)).hasSize(2);
    }

    @Test
    void twoOwnersLeavingAtOnceLeaveOneOwner() throws Exception {
        clubAccess.add(otherClub, "olivia@example.com", ClubRole.OWNER);
        clubAccess.add(otherClub, "sam@example.com", ClubRole.OWNER);

        try (ExecutorService executor = Executors.newSingleThreadExecutor()) {
            CompletableFuture<ErrorCode> second = transaction.execute(status -> {
                clubAccess.remove(otherClub, owner);
                // Starts while the first removal is not committed yet, and has to wait for it.
                var removal = CompletableFuture.supplyAsync(
                        () -> errorOf(() -> clubAccess.remove(otherClub, staff)), executor);
                await().until(() -> removal.isDone() || lockWaiters() > 0);
                return removal;
            });

            assertThat(second.get()).isEqualTo(ErrorCode.LAST_OWNER);
        }
        assertThat(clubAccess.team(otherClub, ClubRole.OWNER)).extracting(TeamMember::userId).containsExactly(staff);
    }

    @Test
    void removingKeepsTheCallersChangesMadeBeforeAndAfter() {
        UUID court = data.court(club).name("Court 1").insert();

        transaction.executeWithoutResult(status -> {
            CourtEntity loaded = entityManager.find(CourtEntity.class, court);
            ClubEntity clubEntity = entityManager.find(ClubEntity.class, club);
            ReflectionTestUtils.setField(loaded, "name", "Changed before");
            clubAccess.remove(club, staff);
            ReflectionTestUtils.setField(clubEntity, "name", "Changed after");
        });

        assertThat(jdbc.sql("SELECT name FROM court WHERE id = :id").param("id", court).query(String.class).single())
                .isEqualTo("Changed before");
        assertThat(jdbc.sql("SELECT name FROM club WHERE id = :id").param("id", club).query(String.class).single())
                .isEqualTo("Changed after");
    }

    @Test
    void aRemovedMemberIsGoneForTheRestOfTheTransaction() {
        signIn(staff);

        transaction.executeWithoutResult(status -> {
            // Loads the membership, so it is cached when it is removed.
            assertThat(clubAccess.require(club, ClubRole.STAFF)).isEqualTo(ClubRole.STAFF);
            clubAccess.remove(club, staff);

            assertThat(errorOf(() -> clubAccess.require(club, ClubRole.STAFF))).isEqualTo(ErrorCode.NOT_FOUND);
            assertThat(clubAccess.team(club)).extracting(TeamMember::userId).containsExactly(owner);
            status.setRollbackOnly();
        });
    }

    @Test
    void twoRemovalsOfTheSameMemberAtOnceLeaveOneNotFound() throws Exception {
        try (ExecutorService executor = Executors.newSingleThreadExecutor()) {
            CountDownLatch secondHasLoaded = new CountDownLatch(1);
            CountDownLatch firstHasRemoved = new CountDownLatch(1);
            CompletableFuture<ErrorCode> second = CompletableFuture.supplyAsync(() -> {
                signIn(staff);
                return errorOf(() -> transaction.executeWithoutResult(status -> {
                    // Leaving a club twice: the membership is checked, and cached, before the removal.
                    clubAccess.require(club, ClubRole.STAFF);
                    secondHasLoaded.countDown();
                    awaitUninterruptibly(firstHasRemoved);
                    clubAccess.remove(club, staff);
                }));
            }, executor);

            awaitUninterruptibly(secondHasLoaded);
            transaction.executeWithoutResult(status -> {
                clubAccess.remove(club, staff);
                firstHasRemoved.countDown();
                await().until(() -> second.isDone() || lockWaiters() > 0);
            });

            assertThat(second.get()).isEqualTo(ErrorCode.NOT_FOUND);
        }
        assertThat(clubAccess.team(club)).extracting(TeamMember::userId).containsExactly(owner);
    }

    private static void awaitUninterruptibly(CountDownLatch latch) {
        await().until(() -> latch.getCount() == 0);
    }

    private long lockWaiters() {
        // Asked on another connection: inside the transaction the statistics are a snapshot.
        return CompletableFuture.supplyAsync(() -> jdbc
                        .sql("SELECT count(*) FROM pg_stat_activity WHERE wait_event_type = 'Lock'")
                        .query(Long.class)
                        .single())
                .join();
    }

    private static ErrorCode errorOf(Runnable action) {
        ApiException error = catchThrowableOfType(ApiException.class, action::run);
        return error == null ? null : error.code();
    }
}
