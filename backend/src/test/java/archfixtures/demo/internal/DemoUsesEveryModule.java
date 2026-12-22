package archfixtures.demo.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "demo": it depends on all the other modules. */
class DemoUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    SeedApi seed;
    SharedApi shared;
}
