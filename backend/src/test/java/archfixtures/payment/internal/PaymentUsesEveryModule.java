package archfixtures.payment.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "payment": it depends on all the other modules. */
class PaymentUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
