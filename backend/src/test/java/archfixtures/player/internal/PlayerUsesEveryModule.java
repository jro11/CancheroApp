package archfixtures.player.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "player": it depends on all the other modules. */
class PlayerUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
