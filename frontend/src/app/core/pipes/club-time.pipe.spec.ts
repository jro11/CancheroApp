import { ChangeDetectionStrategy, Component, Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import { LocaleService } from '../i18n/locale.service';
import { ClubTimePipe, formatClubTime } from './club-time.pipe';

@Injectable()
class EmptyLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of({});
  }
}

@Component({
  imports: [ClubTimePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<p data-testid="dt">{{ instant | clubTime: tz : 'datetime' }}</p>`,
})
class ClubTimeHostComponent {
  readonly instant = '2027-01-10T22:30:00Z';
  readonly tz = 'America/Argentina/Cordoba';
}

describe('AC-07-03: ClubTimePipe formats dates in the club time zone', () => {
  it('AC-07-03: renders Cordoba local hours regardless of browser timezone, with 24-hour clock in both languages', () => {
    const instant = '2027-01-10T22:30:00Z'; // 19:30 in America/Argentina/Cordoba (UTC-3), 23:30 in Europe/Madrid
    const cordoba = 'America/Argentina/Cordoba';

    expect(formatClubTime(instant, cordoba, 'time', 'es')).toBe('19:30');
    expect(formatClubTime(instant, cordoba, 'time', 'en')).toBe('19:30');
    expect(formatClubTime(instant, cordoba, 'datetime', 'es')).toBe('domingo 10 de enero, 19:30');
    expect(formatClubTime(instant, cordoba, 'datetime', 'en')).toBe('Sunday, January 10, 19:30');

    // Verify a Saturday instant from the design system example (2026-01-10 is Saturday)
    const saturday = '2026-01-10T22:30:00Z';
    expect(formatClubTime(saturday, cordoba, 'datetime', 'es')).toBe('sábado 10 de enero, 19:30');
    expect(formatClubTime(saturday, cordoba, 'datetime', 'en')).toBe('Saturday, January 10, 19:30');

    // Verify Madrid would be different if browser tz were used accidentally
    expect(formatClubTime(instant, 'Europe/Madrid', 'time', 'es')).toBe('23:30');
  });

  it('AC-07-03: updates rendered text immediately when language changes', async () => {
    await TestBed.configureTestingModule({
      imports: [ClubTimeHostComponent],
      providers: [
        provideHttpClient(),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: EmptyLoader,
        }),
      ],
    }).compileComponents();

    const locale = TestBed.inject(LocaleService);
    await locale.setLang('es', { persist: false, syncProfile: false });

    const fixture = TestBed.createComponent(ClubTimeHostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement.querySelector('[data-testid="dt"]') as HTMLElement;
    expect(el.textContent?.trim()).toBe('domingo 10 de enero, 19:30');

    await locale.setLang('en', { persist: false, syncProfile: false });
    await fixture.whenStable();
    expect(el.textContent?.trim()).toBe('Sunday, January 10, 19:30');
  });
});
