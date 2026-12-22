package archfixtures.booking.internal;

import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "booking": it depends on all the other modules. */
class BookingUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
