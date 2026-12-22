import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, Observable, of } from 'rxjs';
import errorsEs from '../../../../public/i18n/errors/es.json';
import { provideApiConfiguration } from '../../api/api-configuration';
import { Problem } from '../../api/models/problem';
import { Session } from '../../api/models/session';
import { authGuard } from '../guards/auth.guard';
import { clubMemberGuard } from '../guards/club-member.guard';
import { clubOwnerGuard } from '../guards/club-owner.guard';
import { ApiError } from '../http/api-error';
import { apiErrorInterceptor } from '../http/api-error.interceptor';
import { SessionService } from './session.service';

@Injectable()
class TestErrorsLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    if (lang.startsWith('errors/')) {
      return of(errorsEs as unknown as Translation);
    }
    return of({
      errors: {
        network: 'No pudimos conectarnos. Revisá tu conexión y probá de nuevo.',
      },
    });
  }
}

const OWNER_SESSION: Session = {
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
    {
      clubId: 'club-a',
      clubSlug: 'club-a',
      clubName: 'Club A',
      role: 'OWNER',
    },
  ],
};

const STAFF_SESSION: Session = {
  ...OWNER_SESSION,
  memberships: [
    {
      clubId: 'club-a',
      clubSlug: 'club-a',
      clubName: 'Club A',
      role: 'STAFF',
    },
  ],
};

describe('SessionService, apiErrorInterceptor & route guards', () => {
  let httpMock: HttpTestingController;
  let http: HttpClient;
  let session: SessionService;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideApiConfiguration('/api/v1'),
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
            scopes: { keepCasing: true },
          },
          loader: TestErrorsLoader,
        }),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    http = TestBed.inject(HttpClient);
    session = TestBed.inject(SessionService);
    router = TestBed.inject(Router);

    const transloco = TestBed.inject(TranslocoService);
    await firstValueFrom(transloco.load('es'));
    await firstValueFrom(transloco.load('errors/es'));
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads session from /api/v1/auth/session and exposes role helpers', async () => {
    const loadPromise = session.load();
    const req = httpMock.expectOne('/api/v1/auth/session');
    expect(req.request.method).toBe('GET');
    req.flush(OWNER_SESSION);

    await loadPromise;
    expect(session.authenticated()).toBe(true);
    expect(session.isMember('club-a')).toBe(true);
    expect(session.isOwner('club-a')).toBe(true);
    expect(session.isMember('club-b')).toBe(false);
  });

  it('transforms RFC 9457 Problem responses into translated ApiError instances', async () => {
    const promise = firstValueFrom(http.post('/api/v1/clubs/club-a/bookings', {}));

    const req = httpMock.expectOne('/api/v1/clubs/club-a/bookings');
    const problem: Problem = {
      type: 'about:blank',
      title: 'Conflict',
      status: 409,
      code: 'SLOT_TAKEN',
    };
    req.flush(problem, { status: 409, statusText: 'Conflict' });

    await expect(promise).rejects.toBeInstanceOf(ApiError);
    try {
      await promise;
    } catch (err) {
      const apiErr = err as ApiError;
      expect(apiErr.code).toBe('SLOT_TAKEN');
      expect(apiErr.messageKey).toBe('errors.SLOT_TAKEN');
      expect(apiErr.message).toBe(errorsEs.SLOT_TAKEN);
    }
  });

  it('authGuard redirects unauthenticated users to /ingresar with returnUrl', async () => {
    session.clear();
    const result = await TestBed.runInInjectionContext(() =>
      authGuard({} as ActivatedRouteSnapshot, { url: '/mi-cuenta/reservas' } as RouterStateSnapshot),
    );
    expect(result).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(result as UrlTree)).toBe(
      '/ingresar?returnUrl=%2Fmi-cuenta%2Freservas',
    );
  });

  it('clubMemberGuard allows members of the requested club and blocks non-members', async () => {
    session.setSession(OWNER_SESSION);

    const routeA = {
      paramMap: new Map([['clubId', 'club-a']]),
      parent: null,
    } as unknown as ActivatedRouteSnapshot;
    const allowed = await TestBed.runInInjectionContext(() =>
      clubMemberGuard(routeA, { url: '/admin/club-a/agenda' } as RouterStateSnapshot),
    );
    expect(allowed).toBe(true);

    const routeB = {
      paramMap: new Map([['clubId', 'club-b']]),
      parent: null,
    } as unknown as ActivatedRouteSnapshot;
    const blocked = await TestBed.runInInjectionContext(() =>
      clubMemberGuard(routeB, { url: '/admin/club-b/agenda' } as RouterStateSnapshot),
    );
    expect(blocked).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(blocked as UrlTree)).toBe('/admin');
  });

  it('AC-08-03: clubOwnerGuard allows OWNER and redirects STAFF to the club agenda', async () => {
    const route = {
      paramMap: new Map([['clubId', 'club-a']]),
      parent: null,
    } as unknown as ActivatedRouteSnapshot;

    session.setSession(OWNER_SESSION);
    const ownerAllowed = await TestBed.runInInjectionContext(() =>
      clubOwnerGuard(route, { url: '/admin/club-a/estadisticas' } as RouterStateSnapshot),
    );
    expect(ownerAllowed).toBe(true);

    session.setSession(STAFF_SESSION);
    const staffRedirect = await TestBed.runInInjectionContext(() =>
      clubOwnerGuard(route, { url: '/admin/club-a/estadisticas' } as RouterStateSnapshot),
    );
    expect(staffRedirect).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(staffRedirect as UrlTree)).toBe('/admin/club-a/agenda');
  });
});
