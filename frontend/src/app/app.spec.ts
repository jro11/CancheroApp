import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import { ApiConfiguration } from './api/api-configuration';
import { listClubs } from './api/fn/clubs/list-clubs';
import { BookingCreated } from './api/models/booking-created';
import { ClubSummary } from './api/models/club-summary';
import { App } from './app';

@Injectable()
class StubTranslocoLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    if (lang === 'en') {
      return of({
        app: {
          name: 'Doble Pared',
          tagline: 'Book your court in a minute.',
        },
      });
    }
    return of({
      app: {
        name: 'Doble Pared',
        tagline: 'Reservá tu cancha en un minuto.',
      },
    });
  }
}

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([]),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: StubTranslocoLoader,
        }),
      ],
    }).compileComponents();
  });

  it('should create the app shell with router outlet and toast container', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('router-outlet')).not.toBeNull();
    expect(compiled.querySelector('app-toast-container')).not.toBeNull();
  });

  it('AC-11-02: generated OpenAPI models and operations compile with expected contract fields', () => {
    const config = TestBed.inject(ApiConfiguration);
    expect(config.rootUrl).toBe('/api/v1');

    const club: ClubSummary = {
      id: '7b0e6c1e-6f0a-4c56-9a51-0d8f5a1c0001',
      slug: 'club-demo',
      name: 'Club Demo',
      city: 'Córdoba',
      sports: ['PADEL'],
      fromPriceCents: 2400000,
    };

    const created: BookingCreated = {
      reference: 'K7M2QX9P',
      manageToken: 'token',
      checkoutUrl: '/dev/checkout/mock-order',
      holdExpiresAt: '2027-01-10T22:40:00Z',
    };

    expect(club.slug).toBe('club-demo');
    expect(club.name).toBe('Club Demo');
    expect(created.reference).toBe('K7M2QX9P');
    expect(listClubs.PATH).toBe('/clubs');
  });
});
