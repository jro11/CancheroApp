import { provideHttpClient } from '@angular/common/http';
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
import clubEn from '../../../../public/i18n/club/en.json';
import clubEs from '../../../../public/i18n/club/es.json';
import commonEn from '../../../../public/i18n/common/en.json';
import commonEs from '../../../../public/i18n/common/es.json';
import { provideApiConfiguration } from '../../api/api-configuration';
import { ClubSummary } from '../../api/models/club-summary';
import { LocaleService } from '../../core/i18n/locale.service';
import { ClubListPageComponent } from './club-list-page.component';

@Injectable()
class ClubI18nLoader implements TranslocoLoader {
  getTranslation(path: string): Observable<Translation> {
    if (path === 'club/es') {
      return of(clubEs as unknown as Translation);
    }
    if (path === 'club/en') {
      return of(clubEn as unknown as Translation);
    }
    if (path === 'en') {
      return of(commonEn as unknown as Translation);
    }
    return of(commonEs as unknown as Translation);
  }
}

const SEEDED_CLUBS: ClubSummary[] = [
  {
    id: '7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0001',
    slug: 'club-demo',
    name: 'Club Demo',
    city: 'Córdoba',
    sports: ['PADEL', 'FOOTBALL_5'],
    fromPriceCents: 2_400_000,
  },
  {
    id: '7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0002',
    slug: 'club-norte',
    name: 'Club Norte',
    city: 'Córdoba',
    sports: ['PADEL', 'TENNIS'],
    fromPriceCents: 2_800_000,
  },
];

async function settle(fixture: ComponentFixture<ClubListPageComponent>): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await fixture.whenStable();
  fixture.detectChanges();
}

describe('ClubListPageComponent', () => {
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ClubListPageComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        provideApiConfiguration('/api/v1'),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: ClubI18nLoader,
        }),
        provideTranslocoScope('club'),
      ],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    await firstValueFrom(TestBed.inject(TranslocoService).load('es'));
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('AC-07-08: shows skeleton while loading, renders clubs as single links with CourtPlan, and switches language', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-skeleton [aria-busy="true"]')).not.toBeNull();

    const req = httpMock.expectOne('/api/v1/clubs');
    expect(req.request.method).toBe('GET');
    req.flush(SEEDED_CLUBS);
    await settle(fixture);

    const textEs = fixture.nativeElement.textContent as string;
    expect(textEs).toContain('¿Dónde jugás?');
    expect(textEs).toContain('Club Demo');
    expect(textEs).toContain('Club Norte');
    expect(textEs).toContain('Córdoba. Pádel y fútbol 5');
    expect(textEs).toContain('Córdoba. Pádel y tenis');
    expect(textEs).toContain('Turnos desde');
    expect(textEs).toContain('24.000');
    expect(textEs).toContain('28.000');

    const links = Array.from(fixture.nativeElement.querySelectorAll('ul a')) as HTMLAnchorElement[];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/c/club-demo',
      '/c/club-norte',
    ]);
    expect(fixture.nativeElement.querySelectorAll('app-court-plan').length).toBe(4);

    const locale = TestBed.inject(LocaleService);
    await locale.setLang('en', { persist: false, syncProfile: false });
    await settle(fixture);

    const textEn = fixture.nativeElement.textContent as string;
    expect(textEn).toContain('Where are you playing?');
    expect(textEn).toContain('Córdoba. Padel and 5-a-side football');
    expect(textEn).toContain('Córdoba. Padel and tennis');
    expect(textEn).toContain('Slots from');
  });

  it('filters clubs with SportTabs using the sport parameter of listClubs', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/clubs').flush(SEEDED_CLUBS);
    await settle(fixture);

    const tabs = Array.from(
      fixture.nativeElement.querySelectorAll('app-sport-tabs button'),
    ) as HTMLButtonElement[];
    expect(tabs.map((tab) => tab.textContent?.trim())).toEqual([
      'Todos',
      'Pádel',
      'Fútbol 5',
      'Tenis',
    ]);

    tabs[2].click();
    fixture.detectChanges();

    const filteredReq = httpMock.expectOne('/api/v1/clubs?sport=FOOTBALL_5');
    expect(filteredReq.request.method).toBe('GET');
    filteredReq.flush([SEEDED_CLUBS[0]]);
    await settle(fixture);

    expect(fixture.nativeElement.textContent).toContain('Club Demo');
    expect(fixture.nativeElement.textContent).not.toContain('Club Norte');

    tabs[0].click();
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/clubs').flush(SEEDED_CLUBS);
    await settle(fixture);
    expect(fixture.nativeElement.textContent).toContain('Club Norte');
  });

  it('AC-07-08: renders the empty state when the backend returns no clubs', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/clubs').flush([]);
    await settle(fixture);

    expect(fixture.nativeElement.querySelector('app-empty-state')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Todavía no hay clubes disponibles');
  });

  it('AC-07-08: renders the error state and recovers when retry is clicked', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    httpMock
      .expectOne('/api/v1/clubs')
      .flush({ code: 'INTERNAL_ERROR', status: 500 }, { status: 500, statusText: 'Server Error' });
    await settle(fixture);

    expect(fixture.nativeElement.querySelector('app-error-state')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('No pudimos cargar los clubes');

    const retryButton = fixture.nativeElement.querySelector(
      'app-error-state button',
    ) as HTMLButtonElement;
    retryButton.click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-skeleton [aria-busy="true"]')).not.toBeNull();

    httpMock.expectOne('/api/v1/clubs').flush(SEEDED_CLUBS);
    await settle(fixture);

    expect(fixture.nativeElement.querySelector('app-error-state')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Club Demo');
  });
});
