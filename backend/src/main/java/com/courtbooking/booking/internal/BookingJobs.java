package com.courtbooking.booking.internal;

import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;

/** When the maintenance of bookings runs. */
@Configuration(proxyBeanMethods = false)
@EnableScheduling
class BookingJobs {

    private final BookingMaintenance maintenance;

    BookingJobs(BookingMaintenance maintenance) {
        this.maintenance = maintenance;
    }

    @Scheduled(fixedDelayString = "PT30S", initialDelayString = "PT30S")
    void expireRunOutHolds() {
        maintenance.expireRunOutHolds();
    }

    @Scheduled(fixedDelayString = "PT15M", initialDelayString = "PT15M")
    void completeEndedBookings() {
        maintenance.completeEndedBookings();
    }
}
