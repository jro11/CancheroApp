package com.courtbooking.persistence;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.courtbooking.testing.IntegrationTest;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;

class TenantForeignKeyTest extends IntegrationTest {

    @Test
    void ac_02_06_theDatabaseRejectsAPriceRuleWithACourtOfAnotherClub() {
        UUID clubA = data.club().insert();
        UUID clubB = data.club().insert();
        UUID courtOfA = data.court(clubA).insert();

        assertThatThrownBy(() -> data.priceRule(clubB).court(courtOfA).insert())
                .isInstanceOf(DataIntegrityViolationException.class)
                .hasMessageContaining("price_rule_court_id_club_id_fkey");
        assertThat(count("price_rule")).isZero();

        data.priceRule(clubA).court(courtOfA).insert();
        assertThat(count("price_rule")).isOne();
    }
}
