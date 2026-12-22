package archfixtures.stats.internal;

import archfixtures.booking.BookingApi;
import archfixtures.club.ClubApi;
import archfixtures.demo.DemoApi;
import archfixtures.identity.IdentityApi;
import archfixtures.notification.NotificationApi;
import archfixtures.payment.PaymentApi;
import archfixtures.player.PlayerApi;
import archfixtures.seed.SeedApi;
import archfixtures.shared.SharedApi;

/** Breaks every rule of module "stats": it depends on all the other modules. */
class StatsUsesEveryModule {

    IdentityApi identity;
    ClubApi club;
    BookingApi booking;
    PaymentApi payment;
    NotificationApi notification;
    PlayerApi player;
    DemoApi demo;
    SeedApi seed;
    SharedApi shared;
}
