package com.courtbooking.booking.internal;

import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import org.springframework.context.MessageSource;
import org.springframework.context.support.ResourceBundleMessageSource;
import org.springframework.stereotype.Component;

/**
 * What the player reads on the payment page: that this is a deposit, for which court and
 * when. The texts belong to booking only, so the source is not a bean of the application.
 */
@Component
class CheckoutTitles {

    private static final Locale SPANISH = Locale.of("es");
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");

    private final MessageSource texts = texts();

    /**
     * @param language of the booking; anything but English is Spanish
     * @param startsAt in the time zone of the club
     */
    String of(String language, String courtName, ZonedDateTime startsAt) {
        Locale locale = Locale.ENGLISH.getLanguage().equals(language) ? Locale.ENGLISH : SPANISH;
        return texts.getMessage("checkout.title",
                new Object[] {courtName, DATE.format(startsAt), TIME.format(startsAt)}, locale);
    }

    private static MessageSource texts() {
        ResourceBundleMessageSource source = new ResourceBundleMessageSource();
        source.setBasename("i18n/booking");
        source.setDefaultEncoding("UTF-8");
        // Never the language of the server.
        source.setFallbackToSystemLocale(false);
        return source;
    }
}
