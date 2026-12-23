import { provideHttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import accountEs from '../../public/i18n/account/es.json';
import adminAgendaEs from '../../public/i18n/admin-agenda/es.json';
import adminBookingsEs from '../../public/i18n/admin-bookings/es.json';
import adminSeriesEs from '../../public/i18n/admin-series/es.json';
import adminSettingsEs from '../../public/i18n/admin-settings/es.json';
import adminStatsEs from '../../public/i18n/admin-stats/es.json';
import authEs from '../../public/i18n/auth/es.json';
import bookingEs from '../../public/i18n/booking/es.json';
import clubEs from '../../public/i18n/club/es.json';
import commonEs from '../../public/i18n/common/es.json';
import demoEs from '../../public/i18n/demo/es.json';
import devCheckoutEs from '../../public/i18n/dev-checkout/es.json';
import devUiEs from '../../public/i18n/dev-ui/es.json';
import errorsEs from '../../public/i18n/errors/es.json';
import homeEs from '../../public/i18n/home/es.json';
import { App } from './app';
import { routes } from './app.routes';
import { TranslatedTitleStrategy } from './core/i18n/translated-title.strategy';
import { SessionService } from './core/session/session.service';

const ES_SCOPES: Record<string, Translation> = {
  es: commonEs as unknown as Translation,
  'account/es': accountEs as unknown as Translation,
  'admin-agenda/es': adminAgendaEs as unknown as Translation,
  'admin-bookings/es': adminBookingsEs as unknown as Translation,
  'admin-series/es': adminSeriesEs as unknown as Translation,
  'admin-settings/es': adminSettingsEs as unknown as Translation,
  'admin-stats/es': adminStatsEs as unknown as Translation,
  'auth/es': authEs as unknown as Translation,
  'booking/es': bookingEs as unknown as Translation,
  'club/es': clubEs as unknown as Translation,
  'demo/es': demoEs as unknown as Translation,
  'dev-checkout/es': devCheckoutEs as unknown as Translation,
  'dev-ui/es': devUiEs as unknown as Translation,
  'errors/es': errorsEs as unknown as Translation,
  'home/es': homeEs as unknown as Translation,
};

@Injectable()
class AllScopesEsLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    return of(ES_SCOPES[lang] ?? {});
  }
}

interface RouteExpectation {
  readonly url: string;
  readonly heading: string;
  readonly title: string;
}

describe('Application routes render headings and titles for every public and private route', () => {
  let router: Router;
  let session: SessionService;
  let title: Title;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
            scopes: { keepCasing: true },
          },
          loader: AllScopesEsLoader,
        }),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    session = TestBed.inject(SessionService);
    title = TestBed.inject(Title);
  });

  const publicRoutes: readonly RouteExpectation[] = [
    { url: '/', heading: homeEs.heading, title: `${homeEs.title} · Doble Pared` },
    { url: '/clubes', heading: clubEs.list.heading, title: `${clubEs.list.title} · Doble Pared` },
    {
      url: '/c/club-demo',
      heading: clubEs.detail.heading,
      title: `${clubEs.detail.title} · Doble Pared`,
    },
    {
      url: '/reservar',
      heading: bookingEs.checkout.heading,
      title: `${bookingEs.checkout.title} · Doble Pared`,
    },
    {
      url: '/reserva/K7M2QX9P/estado',
      heading: bookingEs.status.heading,
      title: `${bookingEs.status.title} · Doble Pared`,
    },
    {
      url: '/reserva/K7M2QX9P',
      heading: bookingEs.detail.heading,
      title: `${bookingEs.detail.title} · Doble Pared`,
    },
    {
      url: '/dev/checkout/mock-order',
      heading: devCheckoutEs.heading,
      title: `${devCheckoutEs.title} · Doble Pared`,
    },
    {
      url: '/legal/privacidad',
      heading: homeEs.privacy.heading,
      title: `${homeEs.privacy.title} · Doble Pared`,
    },
    {
      url: '/legal/terminos',
      heading: homeEs.terms.heading,
      title: `${homeEs.terms.title} · Doble Pared`,
    },
    {
      url: '/arrepentimiento',
      heading: homeEs.regret.heading,
      title: `${homeEs.regret.title} · Doble Pared`,
    },
    {
      url: '/ingresar',
      heading: authEs.login.heading,
      title: `${authEs.login.title} · Doble Pared`,
    },
    {
      url: '/crear-cuenta',
      heading: authEs.register.heading,
      title: `${authEs.register.title} · Doble Pared`,
    },
    {
      url: '/recuperar-clave',
      heading: authEs.forgotPassword.heading,
      title: `${authEs.forgotPassword.title} · Doble Pared`,
    },
    {
      url: '/restablecer-clave',
      heading: authEs.resetPassword.heading,
      title: `${authEs.resetPassword.title} · Doble Pared`,
    },
    {
      url: '/verificar-email',
      heading: authEs.verifyEmail.heading,
      title: `${authEs.verifyEmail.title} · Doble Pared`,
    },
    { url: '/demo', heading: demoEs.heading, title: `${demoEs.title} · Doble Pared` },
    { url: '/dev/ui', heading: devUiEs.heading, title: `${devUiEs.title} · Doble Pared` },
    {
      url: '/ruta-inexistente',
      heading: commonEs.notFound.heading,
      title: `${commonEs.notFound.title} · Doble Pared`,
    },
  ];

  const privateRoutes: readonly RouteExpectation[] = [
    {
      url: '/mi-cuenta/reservas',
      heading: accountEs.bookings.heading,
      title: `${accountEs.bookings.title} · Doble Pared`,
    },
    {
      url: '/mi-cuenta/favoritos',
      heading: accountEs.favorites.heading,
      title: `${accountEs.favorites.title} · Doble Pared`,
    },
    {
      url: '/mi-cuenta/alertas',
      heading: accountEs.alerts.heading,
      title: `${accountEs.alerts.title} · Doble Pared`,
    },
    {
      url: '/mi-cuenta/perfil',
      heading: accountEs.profile.heading,
      title: `${accountEs.profile.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/agenda',
      heading: adminAgendaEs.heading,
      title: `${adminAgendaEs.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/reservas',
      heading: adminBookingsEs.heading,
      title: `${adminBookingsEs.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/turnos-fijos',
      heading: adminSeriesEs.heading,
      title: `${adminSeriesEs.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/estadisticas',
      heading: adminStatsEs.heading,
      title: `${adminStatsEs.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/configuracion/club',
      heading: adminSettingsEs.club.heading,
      title: `${adminSettingsEs.club.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/configuracion/canchas',
      heading: adminSettingsEs.courts.heading,
      title: `${adminSettingsEs.courts.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/configuracion/horarios',
      heading: adminSettingsEs.hours.heading,
      title: `${adminSettingsEs.hours.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/configuracion/precios',
      heading: adminSettingsEs.prices.heading,
      title: `${adminSettingsEs.prices.title} · Doble Pared`,
    },
    {
      url: '/admin/club-1/configuracion/equipo',
      heading: adminSettingsEs.team.heading,
      title: `${adminSettingsEs.team.title} · Doble Pared`,
    },
  ];

  it('renders the expected heading and page title for every public route including /', async () => {
    session.clear();
    const fixture = TestBed.createComponent(App);

    for (const route of publicRoutes) {
      const ok = await router.navigateByUrl(route.url);
      await fixture.whenStable();

      expect(ok, `navigate to ${route.url}`).toBe(true);
      expect(router.url, `url for ${route.url}`).toBe(route.url);
      const h1 = (fixture.nativeElement as HTMLElement).querySelector('main h1');
      expect(h1?.textContent?.trim(), `h1 on ${route.url}`).toBe(route.heading);
      expect(title.getTitle(), `title on ${route.url}`).toBe(route.title);
    }
  });

  it('renders the expected heading and page title for every authenticated account and admin route', async () => {
    session.setSession({
      authenticated: true,
      demo: false,
      user: {
        id: 'u-1',
        email: 'owner@example.com',
        fullName: 'Olivia Owner',
        phone: null,
        locale: 'es',
        emailVerified: true,
      },
      memberships: [
        { clubId: 'club-1', clubSlug: 'club-demo', clubName: 'Club Demo', role: 'OWNER' },
      ],
    });

    const fixture = TestBed.createComponent(App);

    for (const route of privateRoutes) {
      const ok = await router.navigateByUrl(route.url);
      await fixture.whenStable();

      expect(ok, `navigate to ${route.url}`).toBe(true);
      expect(router.url, `url for ${route.url}`).toBe(route.url);
      const h1 = (fixture.nativeElement as HTMLElement).querySelector('main h1');
      expect(h1?.textContent?.trim(), `h1 on ${route.url}`).toBe(route.heading);
      expect(title.getTitle(), `title on ${route.url}`).toBe(route.title);
    }
  });
});
