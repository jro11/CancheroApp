import { Listbox, Option } from '@angular/aria/listbox';
import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

export interface DateStripDay {
  /** ISO local date string `YYYY-MM-DD`. */
  readonly date: string;
  /** Short weekday label, e.g. `sáb` / `Sat`. */
  readonly weekdayLabel: string;
  /** Day of month number, e.g. `10`. */
  readonly dayNumber: string;
  /** Short month label, e.g. `ene` / `Jan`. */
  readonly monthLabel: string;
  readonly isToday?: boolean;
  readonly isTomorrow?: boolean;
  readonly outsideWindow?: boolean;
  readonly closed?: boolean;
}

@Component({
  selector: 'app-date-strip',
  imports: [Listbox, Option, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="w-full overflow-x-auto border-y border-line bg-surface">
      <div
        ngListbox
        [value]="listboxValue()"
        (valueChange)="onValueChange($event)"
        [multi]="false"
        orientation="horizontal"
        [wrap]="false"
        focusMode="roving"
        selectionMode="follow"
        [attr.aria-label]="ariaLabel() || ('ui.dateStrip.label' | transloco)"
        class="flex min-w-max divide-x divide-line"
      >
        @for (day of days(); track day.date) {
          <div
            ngOption
            [value]="day.date"
            [label]="dayOptionLabel(day)"
            [disabled]="false"
            class="group relative flex min-h-[64px] min-w-[76px] cursor-pointer flex-col items-center justify-center gap-0.5 px-3 py-2 text-center transition-colors duration-[var(--motion-fast)] select-none hover:bg-bg focus-visible:z-10 aria-selected:bg-court aria-selected:text-surface"
            [class.bg-taken]="day.outsideWindow && selectedDate() !== day.date"
            [class.text-muted]="day.outsideWindow && selectedDate() !== day.date"
          >
            <span
              class="text-[0.75rem] leading-4 font-semibold tracking-wide uppercase"
              [class.text-surface]="selectedDate() === day.date"
              [class.text-muted]="selectedDate() !== day.date"
            >
              @if (day.isToday) {
                {{ 'ui.dateStrip.today' | transloco }}
              } @else if (day.isTomorrow) {
                {{ 'ui.dateStrip.tomorrow' | transloco }}
              } @else {
                {{ day.weekdayLabel }}
              }
            </span>

            <span class="type-slot leading-none">
              {{ day.dayNumber }}
            </span>

            <span
              class="text-[0.75rem] leading-4"
              [class.text-surface]="selectedDate() === day.date"
              [class.text-muted]="selectedDate() !== day.date"
            >
              {{ day.monthLabel }}
            </span>

            @if (day.outsideWindow) {
              <span
                class="mt-0.5 border border-current px-1 text-[0.6875rem] leading-4 font-semibold"
                [attr.title]="'ui.dateStrip.outsideWindow' | transloco"
              >
                +
                <span class="sr-only">{{ 'ui.dateStrip.outsideWindow' | transloco }}</span>
              </span>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class DateStripComponent {
  readonly days = input.required<readonly DateStripDay[]>();
  readonly selectedDate = model<string>('');
  readonly ariaLabel = input<string>('');

  protected readonly listboxValue = computed<string[]>(() => {
    const current = this.selectedDate();
    return current ? [current] : [];
  });

  protected onValueChange(values: string[]): void {
    if (values.length > 0 && values[0] !== this.selectedDate()) {
      this.selectedDate.set(values[0]);
    }
  }

  protected dayOptionLabel(day: DateStripDay): string {
    return `${day.weekdayLabel} ${day.dayNumber} ${day.monthLabel}`;
  }
}
