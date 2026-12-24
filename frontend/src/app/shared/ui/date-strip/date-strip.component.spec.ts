import { ChangeDetectionStrategy, Component, Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import commonEs from '../../../../../public/i18n/common/es.json';
import { DateStripComponent, DateStripDay } from './date-strip.component';

@Injectable()
class CommonEsLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of(commonEs as unknown as Translation);
  }
}

function makeDays(count: number): DateStripDay[] {
  return Array.from({ length: count }, (_, idx) => {
    const day = 10 + idx;
    return {
      date: `2027-01-${String(day).padStart(2, '0')}`,
      weekdayLabel: 'Lun',
      dayNumber: String(day),
      monthLabel: 'ene',
      isToday: idx === 0,
      isTomorrow: idx === 1,
      outsideWindow: idx > 7,
    };
  });
}

@Component({
  imports: [DateStripComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<app-date-strip [days]="days()" [(selectedDate)]="selectedDate" />`,
})
class DateStripHostComponent {
  readonly days = signal<readonly DateStripDay[]>(makeDays(11));
  readonly selectedDate = signal<string>('2027-01-17');
}

function mockStripGeometry(container: HTMLElement, optionWidth = 48, visibleWidth = 288): void {
  const options = Array.from(container.querySelectorAll<HTMLElement>('[data-date]'));
  Object.defineProperty(container, 'clientWidth', { configurable: true, value: visibleWidth });
  Object.defineProperty(container, 'scrollWidth', {
    configurable: true,
    value: options.length * optionWidth,
  });
  container.getBoundingClientRect = () =>
    ({
      left: 16,
      right: 16 + visibleWidth,
      top: 0,
      bottom: 60,
      width: visibleWidth,
      height: 60,
      x: 16,
      y: 0,
      toJSON: () => ({}),
    }) as DOMRect;

  options.forEach((opt, idx) => {
    opt.getBoundingClientRect = () => {
      const left = 16 + idx * optionWidth - container.scrollLeft;
      return {
        left,
        right: left + optionWidth,
        top: 0,
        bottom: 60,
        width: optionWidth,
        height: 60,
        x: left,
        y: 0,
        toJSON: () => ({}),
      } as DOMRect;
    };
  });
}

describe('DateStripComponent horizontal visibility', () => {
  it('scrolls only the strip container to bring an off-screen selected day into view on load and after updates, respecting reduced motion', async () => {
    let reducedMotion = false;
    const origMatchMedia = window.matchMedia;
    window.matchMedia = ((query: string) =>
      ({
        matches: query.includes('prefers-reduced-motion') ? reducedMotion : false,
        media: query,
        onchange: null,
        addListener: () => undefined,
        removeListener: () => undefined,
        addEventListener: () => undefined,
        removeEventListener: () => undefined,
        dispatchEvent: () => false,
      }) as MediaQueryList) as typeof window.matchMedia;

    try {
      await TestBed.configureTestingModule({
        imports: [DateStripHostComponent],
        providers: [
          provideTransloco({
            config: {
              availableLangs: ['es'],
              defaultLang: 'es',
              reRenderOnLangChange: true,
            },
            loader: CommonEsLoader,
          }),
        ],
      }).compileComponents();

      const fixture = TestBed.createComponent(DateStripHostComponent);
      const container = fixture.nativeElement.querySelector('.overflow-x-auto') as HTMLElement;
      const scrollCalls: ScrollToOptions[] = [];
      container.scrollTo = ((opts: ScrollToOptions) => {
        scrollCalls.push(opts);
        if (typeof opts.left === 'number') {
          container.scrollLeft = opts.left;
        }
      }) as typeof container.scrollTo;

      // Render DOM nodes first, attach geometry where index 7 (2027-01-17) is off-screen right
      fixture.componentInstance.selectedDate.set('');
      fixture.detectChanges();
      mockStripGeometry(container, 48, 288);

      // Initial selected day at index 7 (x=352..400 > right=304) aligns instantly via scrollLeft
      fixture.componentInstance.selectedDate.set('2027-01-17');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(scrollCalls.length).toBe(0);
      expect(container.scrollLeft).toBeGreaterThan(0);
      const day7 = container.querySelector('[data-date="2027-01-17"]') as HTMLElement;
      expect(day7.getBoundingClientRect().left).toBeGreaterThanOrEqual(
        container.getBoundingClientRect().left,
      );
      expect(day7.getBoundingClientRect().right).toBeLessThanOrEqual(
        container.getBoundingClientRect().right,
      );

      // Subsequent update to day 0 (now off-screen left) uses smooth scrolling when motion is allowed
      fixture.componentInstance.selectedDate.set('2027-01-10');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(scrollCalls.length).toBe(1);
      expect(scrollCalls[0].behavior).toBe('smooth');
      expect(container.scrollLeft).toBe(0);

      // With prefers-reduced-motion: reduce, moving back to day 9 updates scrollLeft directly (no smooth scrollTo)
      reducedMotion = true;
      fixture.componentInstance.selectedDate.set('2027-01-19');
      fixture.detectChanges();
      await fixture.whenStable();

      expect(scrollCalls.length).toBe(1);
      expect(container.scrollLeft).toBeGreaterThan(0);
    } finally {
      window.matchMedia = origMatchMedia;
    }
  });
});
