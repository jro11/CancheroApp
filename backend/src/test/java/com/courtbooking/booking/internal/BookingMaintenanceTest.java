package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import com.courtbooking.api.model.BookingStatus;
import com.courtbooking.booking.BookingExpired;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

class BookingMaintenanceTest extends BookingScenario {

    @Autowired
    private BookingMaintenance maintenance;

    @Test
    void expiresOnlyTheHoldsThatRanOut() {
        Held old = hold(tomorrowAt("18:00"));
        clock.advance(Duration.ofMinutes(5));
        Held fresh = hold(tomorrowAt("19:30"));
        clock.advance(Duration.ofMinutes(5));

        maintenance.expireRunOutHolds();
        maintenance.expireRunOutHolds();

        assertThat(status(old.id())).isEqualTo("EXPIRED");
        assertThat(status(fresh.id())).isEqualTo("PENDING_PAYMENT");
        assertThat(events.of(BookingExpired.class)).extracting(BookingExpired::bookingId).containsExactly(old.id());
    }

    @Test
    void workThroughMoreThanOneBatch() {
        Instant first = tomorrowAt("00:00").plus(Duration.ofDays(1));
        for (int i = 0; i < 250; i++) {
            Instant startsAt = first.plus(Duration.ofHours(2L * i));
            data.booking(club, court).status(BookingStatus.PENDING_PAYMENT)
                    .between(startsAt, startsAt.plus(Duration.ofHours(1))).insert();
        }
        clock.advance(Duration.ofMinutes(10));

        maintenance.expireRunOutHolds();

        assertThat(occupying()).isZero();
    }

    @Test
    void leavesAHoldThatSomeoneElseIsChanging() throws Exception {
        Held held = hold(tomorrowAt("18:00"));
        clock.advance(Duration.ofMinutes(10));
        CountDownLatch locked = new CountDownLatch(1);
        CountDownLatch release = new CountDownLatch(1);
        CompletableFuture<Void> other = CompletableFuture.runAsync(() -> inTransaction(() -> {
            jdbc.sql("SELECT id FROM booking WHERE id = :id FOR UPDATE").param("id", held.id())
                    .query(UUID.class).single();
            locked.countDown();
            await(release);
        }));
        await(locked);

        try {
            // Returns while the row is still locked: it does not wait for it.
            maintenance.expireRunOutHolds();
            assertThat(status(held.id())).isEqualTo("PENDING_PAYMENT");
        } finally {
            release.countDown();
        }
        other.get(10, TimeUnit.SECONDS);
    }

    @Test
    void completesConfirmedBookingsOneHourAfterTheyEnd() {
        UUID ended = data.booking(club, court).between(at(TODAY, "09:00"), at(TODAY, "10:30")).insert();
        UUID justEnded = data.booking(club, court).between(at(TODAY, "10:30"), at(TODAY, "11:30")).insert();
        UUID block = data.booking(club, court).block().between(at(TODAY, "07:00"), at(TODAY, "08:00")).insert();
        UUID cancelled = data.booking(club, court).status(BookingStatus.CANCELLED)
                .between(at(TODAY, "09:00"), at(TODAY, "10:30")).insert();
        UUID noShow = data.booking(club, court).status(BookingStatus.NO_SHOW)
                .between(at(TODAY, "06:00"), at(TODAY, "07:00")).insert();

        maintenance.completeEndedBookings();

        assertThat(status(ended)).isEqualTo("COMPLETED");
        assertThat(status(justEnded)).isEqualTo("CONFIRMED");
        assertThat(status(block)).isEqualTo("CONFIRMED");
        assertThat(status(cancelled)).isEqualTo("CANCELLED");
        assertThat(status(noShow)).isEqualTo("NO_SHOW");
    }

    private static void await(CountDownLatch latch) {
        try {
            assertThat(latch.await(10, TimeUnit.SECONDS)).isTrue();
        } catch (InterruptedException exception) {
            throw new AssertionError(exception);
        }
    }
}
