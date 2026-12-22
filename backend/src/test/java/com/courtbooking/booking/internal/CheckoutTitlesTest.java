package com.courtbooking.booking.internal;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.time.ZonedDateTime;
import java.util.Locale;
import java.util.Properties;
import java.util.Set;
import org.junit.jupiter.api.Test;

class CheckoutTitlesTest {

    private static final ZonedDateTime START = ZonedDateTime.parse("2027-01-10T19:30-03:00");

    private final CheckoutTitles titles = new CheckoutTitles();

    @Test
    void saysDepositInSpanishAndInEnglish() {
        assertThat(titles.of("es", "Cancha 1", START)).isEqualTo("Seña Cancha 1, 10/01 19:30");
        assertThat(titles.of("en", "Cancha 1", START)).isEqualTo("Deposit Cancha 1, 10/01 19:30");
    }

    @Test
    void anUnknownLanguageIsSpanishWhateverTheServerSpeaks() {
        Locale server = Locale.getDefault();
        Locale.setDefault(Locale.ENGLISH);
        try {
            assertThat(titles.of("fr", "Cancha 1", START)).isEqualTo("Seña Cancha 1, 10/01 19:30");
        } finally {
            Locale.setDefault(server);
        }
    }

    @Test
    void theNameOfACourtIsTakenAsItIs() {
        assertThat(titles.of("es", "L'Ángulo {0}", START)).isEqualTo("Seña L'Ángulo {0}, 10/01 19:30");
    }

    @Test
    void bothLanguagesHaveTheSameKeys() throws IOException {
        assertThat(keys("es")).isEqualTo(keys("en")).isNotEmpty();
    }

    private static Set<Object> keys(String language) throws IOException {
        Properties properties = new Properties();
        try (Reader reader = new InputStreamReader(
                CheckoutTitlesTest.class.getResourceAsStream("/i18n/booking_" + language + ".properties"),
                StandardCharsets.UTF_8)) {
            properties.load(reader);
        }
        return properties.keySet();
    }
}
