package archfixtures.club.internal;

import archfixtures.booking.BookingApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;
import archfixtures.stats.StatsApi;

/** Breaks every rule of module "club": it depends on all the other modules. */
class ClubUsesEveryModule {

    IdentityApi identity;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    StatsApi stats;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
