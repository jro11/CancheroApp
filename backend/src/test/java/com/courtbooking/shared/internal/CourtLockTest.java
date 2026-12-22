package com.courtbooking.shared.internal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.catchThrowableOfType;

import com.courtbooking.api.model.ErrorCode;
import com.courtbooking.shared.ApiException;
import com.courtbooking.shared.CourtLock;
import com.courtbooking.testing.IntegrationTest;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.UUID;
import javax.sql.DataSource;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.transaction.IllegalTransactionStateException;
import org.springframework.transaction.support.TransactionTemplate;

class CourtLockTest extends IntegrationTest {

    private static final String LOCK_NOW = "SELECT id FROM court WHERE id = ? FOR NO KEY UPDATE NOWAIT";

    @Autowired
    private CourtLock courtLock;

    @Autowired
    private TransactionTemplate transaction;

    @Autowired
    private DataSource dataSource;

    @Test
    void needsATransaction() {
        assertThatThrownBy(() -> courtLock.acquire(UUID.randomUUID()))
                .isInstanceOf(IllegalTransactionStateException.class);
    }

    @Test
    void anUnknownCourtIsNotFound() {
        ApiException error = catchThrowableOfType(ApiException.class,
                () -> transaction.executeWithoutResult(status -> courtLock.acquire(UUID.randomUUID())));

        assertThat(error.code()).isEqualTo(ErrorCode.NOT_FOUND);
    }

    @Test
    void holdsTheCourtUntilTheTransactionEnds() throws SQLException {
        UUID club = data.club().insert();
        UUID court = data.court(club).insert();

        // A second connection of the pool stands for another request.
        try (Connection other = dataSource.getConnection()) {
            transaction.executeWithoutResult(status -> {
                courtLock.acquire(court);
                assertThatThrownBy(() -> lockNow(other, court))
                        .isInstanceOfSatisfying(SQLException.class,
                                error -> assertThat(error.getSQLState()).isEqualTo("55P03"));
            });

            lockNow(other, court);
        }
    }

    @Test
    void doesNotStopRowsThatOnlyReferenceTheCourt() throws SQLException {
        UUID club = data.club().insert();
        UUID court = data.court(club).insert();

        try (Connection other = dataSource.getConnection(); Statement statement = other.createStatement()) {
            statement.execute("SET lock_timeout = '2s'");
            transaction.executeWithoutResult(status -> {
                courtLock.acquire(court);
                try {
                    statement.executeUpdate("""
                            INSERT INTO booking_series (id, club_id, court_id, weekday, starts_minute, ends_minute,
                                starts_on, ends_on, customer_name)
                            VALUES (gen_random_uuid(), '%s', '%s', 1, 600, 690, '2027-01-11', '2027-02-11', 'Team')
                            """.formatted(club, court));
                } catch (SQLException exception) {
                    throw new AssertionError("The lock blocked an insert", exception);
                }
            });
            statement.execute("RESET lock_timeout");
        }
    }

    private static void lockNow(Connection connection, UUID court) throws SQLException {
        try (PreparedStatement statement = connection.prepareStatement(LOCK_NOW)) {
            statement.setObject(1, court);
            statement.executeQuery().close();
        }
    }
}
