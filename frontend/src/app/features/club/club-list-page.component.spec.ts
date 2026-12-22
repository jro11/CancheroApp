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
import { Observable, of } from 'rxjs';
import clubEn from '../../../../public/i18n/club/en.json';
import clubEs from '../../../../public/i18n/club/es.json';
import commonEn from '../../../../public/i18n/common/en.json';
import commonEs from '../../../../public/i18n/common/es.json';
import { provideApiConfiguration } from '../../api/api-configuration';
import { ClubSummary } from '../../api/models/club-summary';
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
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('shows skeleton while loading and renders clubs in es and en on success', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-skeleton [aria-busy="true"]')).not.toBeNull();

    const req = httpMock.expectOne('/api/v1/clubs');
    expect(req.request.method).toBe('GET');
    req.flush(SEEDED_CLUBS);
    await settle(fixture);

    const textEs = fixture.nativeElement.textContent as string;
    expect(textEs).toContain('Clubes disponibles');
    expect(textEs).toContain('Club Demo');
    expect(textEs).toContain('Club Norte');
    expect(textEs).toContain('Pádel');
    expect(textEs).toContain('Fútbol 5');
    expect(textEs).toContain('Tenis');
    expect(textEs).toContain('24.000');
    expect(textEs).toContain('28.000');

    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/c/club-demo',
      '/c/club-norte',
    ]);

    const transloco = TestBed.inject(TranslocoService);
    transloco.setActiveLang('en');
    await settle(fixture);

    const textEn = fixture.nativeElement.textContent as string;
    expect(textEn).toContain('Available clubs');
    expect(textEn).toContain('Padel');
    expect(textEn).toContain('5-a-side football');
    expect(textEn).toContain('Tennis');
    expect(textEn).toContain('View time slots');
  });

  it('renders the empty state when the backend returns no clubs', async () => {
    const fixture = TestBed.createComponent(ClubListPageComponent);
    fixture.detectChanges();

    httpMock.expectOne('/api/v1/clubs').flush([]);
    await settle(fixture);

    expect(fixture.nativeElement.querySelector('app-empty-state')).not.toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Todavía no hay clubes disponibles');
  });

  it('renders the error state and recovers when retry is clicked', async () => {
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
