import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  provideTransloco,
  provideTranslocoScope,
  Translation,
  TranslocoLoader,
  TranslocoService,
} from '@jsverse/transloco';
import { firstValueFrom, Observable, of } from 'rxjs';
import commonEn from '../../../../public/i18n/common/en.json';
import commonEs from '../../../../public/i18n/common/es.json';
import errorsEn from '../../../../public/i18n/errors/en.json';
import errorsEs from '../../../../public/i18n/errors/es.json';
import homeEn from '../../../../public/i18n/home/en.json';
import homeEs from '../../../../public/i18n/home/es.json';
import { provideApiConfiguration } from '../../api/api-configuration';
import { ClubSummary } from '../../api/models/club-summary';
import { apiErrorInterceptor } from '../../core/http/api-error.interceptor';
import { LocaleService } from '../../core/i18n/locale.service';
import { HomePageComponent } from './home-page.component';
import { PrivacyPageComponent } from './privacy-page.component';
import { RegretPageComponent } from './regret-page.component';
import { TermsPageComponent } from './terms-page.component';

const TRANSLATIONS: Record<string, Translation> = {
  es: commonEs as unknown as Translation,
  en: commonEn as unknown as Translation,
  'home/es': homeEs as unknown as Translation,
  'home/en': homeEn as unknown as Translation,
  'errors/es': errorsEs as unknown as Translation,
  'errors/en': errorsEn as unknown as Translation,
};

@Injectable()
class HomeI18nLoader implements TranslocoLoader {
  getTranslation(path: string): Observable<Translation> {
    return of(TRANSLATIONS[path] ?? {});
  }
}

const SAMPLE_CLUBS: ClubSummary[] = [
  {
    id: '7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0001',
    slug: 'club-demo',
    name: 'Club Demo',
    city: 'Córdoba',
    sports: ['PADEL', 'FOOTBALL_5'],
    fromPriceCents: 2_400_000,
  },
];

async function settle(fixture: ComponentFixture<unknown>): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
}

function setInputValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input'));
  input.dispatchEvent(new Event('blur'));
}

describe('Home, regret, and legal pages', () => {
  let httpMock: HttpTestingController;
  let locale: LocaleService;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
        provideApiConfiguration('/api/v1'),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: HomeI18nLoader,
        }),
        provideTranslocoScope('home'),
      ],
    }).compileComponents();

    const transloco = TestBed.inject(TranslocoService);
    await firstValueFrom(transloco.load('es'));
    await firstValueFrom(transloco.load('errors/es'));
    await firstValueFrom(transloco.load('home/es'));

    httpMock = TestBed.inject(HttpTestingController);
    locale = TestBed.inject(LocaleService);
  });

  afterEach(() => {
    httpMock.verify();
  });

  describe('HomePageComponent', () => {
    it('AC-07-08: renders loading, success with CourtScene, visible regret link, no demo link, and switches language', async () => {
      const fixture = TestBed.createComponent(HomePageComponent);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('app-skeleton [aria-busy="true"]')).not.toBeNull();

      httpMock.expectOne('/api/v1/clubs').flush(SAMPLE_CLUBS);
      await settle(fixture);

      const textEs = fixture.nativeElement.textContent as string;
      expect(textEs).toContain(homeEs.heading);
      expect(textEs).toContain('Club Demo');
      expect(textEs).toContain('Botón de arrepentimiento');
      expect(fixture.nativeElement.querySelectorAll('app-court-scene').length).toBe(2);
      expect(fixture.nativeElement.querySelector('a[href="/demo"]')).toBeNull();
      expect(fixture.nativeElement.querySelector('a[href="/arrepentimiento"]')).not.toBeNull();
      expect(fixture.nativeElement.querySelector('a[href="/clubes"]')).not.toBeNull();

      await locale.setLang('en', { persist: false, syncProfile: false });
      await settle(fixture);
      expect(fixture.nativeElement.textContent).toContain(homeEn.heading);
    });

    it('AC-07-08: renders empty state when no clubs exist', async () => {
      const fixture = TestBed.createComponent(HomePageComponent);
      fixture.detectChanges();

      httpMock.expectOne('/api/v1/clubs').flush([]);
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('app-empty-state')).not.toBeNull();
    });

    it('AC-07-08: renders error state and recovers on retry', async () => {
      const fixture = TestBed.createComponent(HomePageComponent);
      fixture.detectChanges();

      httpMock.expectOne('/api/v1/clubs').error(new ProgressEvent('error'));
      await settle(fixture);

      expect(fixture.nativeElement.querySelector('app-error-state')).not.toBeNull();
      expect(fixture.nativeElement.textContent).toContain(commonEs.errors.network);

      const retryBtn = fixture.nativeElement.querySelector('app-error-state button') as HTMLButtonElement;
      retryBtn.click();
      fixture.detectChanges();

      httpMock.expectOne('/api/v1/clubs').flush(SAMPLE_CLUBS);
      await settle(fixture);
      expect(fixture.nativeElement.textContent).toContain('Club Demo');
    });
  });

  describe('RegretPageComponent', () => {
    it('submits resendBookingLink, shows neutral confirmation, preserves values on lang switch (AC-07-02), and handles errors', async () => {
      const fixture = TestBed.createComponent(RegretPageComponent);
      fixture.detectChanges();

      const refInput = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      const emailInput = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
      const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;

      setInputValue(refInput, 'k7m2qx9p');
      setInputValue(emailInput, 'player@example.com');
      fixture.detectChanges();

      await locale.setLang('en', { persist: false, syncProfile: false });
      await settle(fixture);
      expect(refInput.value).toBe('k7m2qx9p');
      expect(emailInput.value).toBe('player@example.com');

      await locale.setLang('es', { persist: false, syncProfile: false });
      await settle(fixture);

      // RATE_LIMITED
      formEl.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      httpMock
        .expectOne('/api/v1/booking-links')
        .flush(JSON.stringify({ code: 'RATE_LIMITED', status: 429 }), {
          status: 429,
          statusText: 'Too Many Requests',
        });
      await settle(fixture);
      expect(fixture.nativeElement.textContent).toContain(errorsEs.RATE_LIMITED);

      // Network error
      formEl.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      httpMock.expectOne('/api/v1/booking-links').error(new ProgressEvent('error'));
      await settle(fixture);
      expect(fixture.nativeElement.textContent).toContain(commonEs.errors.network);

      // 204 neutral response
      formEl.dispatchEvent(new Event('submit'));
      fixture.detectChanges();
      const req = httpMock.expectOne('/api/v1/booking-links');
      expect(req.request.body).toEqual({
        reference: 'K7M2QX9P',
        email: 'player@example.com',
      });
      req.flush(null, { status: 204, statusText: 'No Content' });
      await settle(fixture);

      expect(fixture.nativeElement.textContent).toContain('Si los datos coinciden con una reserva');
    });

    it('treats whitespace-only booking reference as empty and sends no request', async () => {
      const fixture = TestBed.createComponent(RegretPageComponent);
      fixture.detectChanges();

      const refInput = fixture.nativeElement.querySelector('input[type="text"]') as HTMLInputElement;
      const emailInput = fixture.nativeElement.querySelector('input[type="email"]') as HTMLInputElement;
      const formEl = fixture.nativeElement.querySelector('form') as HTMLFormElement;

      setInputValue(refInput, '     ');
      setInputValue(emailInput, 'player@example.com');
      fixture.detectChanges();

      formEl.dispatchEvent(new Event('submit'));
      await settle(fixture);

      httpMock.expectNone('/api/v1/booking-links');
      expect(fixture.nativeElement.textContent).toContain(homeEs.regret.validation.referenceRequired);
    });
  });

  describe('Legal pages', () => {
    it('renders PrivacyPageComponent (including 24-month retention and Ley 25.326) and TermsPageComponent in both languages', async () => {
      const privacyFixture = TestBed.createComponent(PrivacyPageComponent);
      privacyFixture.detectChanges();
      expect(privacyFixture.nativeElement.textContent).toContain(homeEs.privacy.heading);
      expect(privacyFixture.nativeElement.textContent).toContain(homeEs.privacy.draftNotice);
      expect(privacyFixture.nativeElement.textContent).toContain('24 meses');
      expect(privacyFixture.nativeElement.textContent).toContain('Ley 25.326');

      const termsFixture = TestBed.createComponent(TermsPageComponent);
      termsFixture.detectChanges();
      expect(termsFixture.nativeElement.textContent).toContain(homeEs.terms.heading);
      expect(termsFixture.nativeElement.querySelector('a[href="/arrepentimiento"]')).not.toBeNull();

      await locale.setLang('en', { persist: false, syncProfile: false });
      await settle(privacyFixture);
      await settle(termsFixture);

      expect(privacyFixture.nativeElement.textContent).toContain(homeEn.privacy.heading);
      expect(privacyFixture.nativeElement.textContent).toContain('24 months');
      expect(privacyFixture.nativeElement.textContent).toContain('Ley 25.326');
      expect(termsFixture.nativeElement.textContent).toContain(homeEn.terms.heading);
    });
  });
});
