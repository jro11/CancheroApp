package archfixtures.identity.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "identity": it depends on all the other modules. */
class IdentityUsesEveryModule {

    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
