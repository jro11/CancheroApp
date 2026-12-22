package archfixtures.notification.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "notification": it depends on all the other modules. */
class NotificationUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
