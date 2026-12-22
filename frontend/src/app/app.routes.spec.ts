import { provideHttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import { routes } from './app.routes';
import { SessionService } from './core/session/session.service';

@Injectable()
class StubLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

describe('Application routes (specs 01, 07, 08, 09, 10 and /dev/ui)', () => {
  let router: Router;
  let session: SessionService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter(routes),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
            scopes: { keepCasing: true },
          },
          loader: StubLoader,
        }),
      ],
    }).compileComponents();

    router = TestBed.inject(Router);
    session = TestBed.inject(SessionService);
  });

  const publicUrls = [
    '/',
    '/clubes',
    '/c/club-demo',
    '/reservar',
    '/reserva/K7M2QX9P/estado',
    '/reserva/K7M2QX9P',
    '/dev/checkout/mock-order',
    '/legal/privacidad',
    '/legal/terminos',
    '/arrepentimiento',
    '/ingresar',
    '/crear-cuenta',
    '/recuperar-clave',
    '/restablecer-clave',
    '/verificar-email',
    '/demo',
    '/dev/ui',
  ];

  it('navigates cleanly to every public, auth, demo and dev route', async () => {
    session.clear();
    for (const url of publicUrls) {
      const ok = await router.navigateByUrl(url);
      expect(ok, `route ${url}`).toBe(true);
      expect(router.url).toBe(url);
    }
  });

  it('navigates cleanly to every authenticated account and admin route for OWNER', async () => {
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

    const protectedUrls = [
      '/mi-cuenta/reservas',
      '/mi-cuenta/favoritos',
      '/mi-cuenta/alertas',
      '/mi-cuenta/perfil',
      '/admin/club-1/agenda',
      '/admin/club-1/reservas',
      '/admin/club-1/turnos-fijos',
      '/admin/club-1/estadisticas',
      '/admin/club-1/configuracion/club',
      '/admin/club-1/configuracion/canchas',
      '/admin/club-1/configuracion/horarios',
      '/admin/club-1/configuracion/precios',
      '/admin/club-1/configuracion/equipo',
    ];

    for (const url of protectedUrls) {
      const ok = await router.navigateByUrl(url);
      expect(ok, `route ${url}`).toBe(true);
      expect(router.url).toBe(url);
    }
  });
});
