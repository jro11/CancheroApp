package archfixtures.shared.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "shared": it depends on all the other modules. */
class SharedUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
}
