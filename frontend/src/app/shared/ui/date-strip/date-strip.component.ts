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
    <div class="w-full overflow-x-auto bg-surface">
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
        class="grid gap-1"
        [class.grid-cols-7]="days().length <= 7"
        [class.grid-flow-col]="days().length > 7"
        [class.auto-cols-[minmax(2.75rem,1fr)]]="days().length > 7"
      >
        @for (day of days(); track day.date) {
          <div
            ngOption
            [value]="day.date"
            [label]="dayOptionLabel(day)"
            [disabled]="false"
            class="group relative flex min-h-[3.75rem] cursor-pointer flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-center transition-colors duration-[var(--motion-fast)] select-none hover:bg-taken focus-visible:z-10 aria-selected:bg-ink aria-selected:text-surface"
            [class.bg-taken]="day.outsideWindow && selectedDate() !== day.date"
            [class.text-muted]="day.outsideWindow && selectedDate() !== day.date"
          >
            <span
              class="text-[0.8125rem] leading-4 font-[550]"
              [class.text-surface]="selectedDate() === day.date"
              [class.text-ink]="selectedDate() !== day.date && !day.outsideWindow"
              [class.text-muted]="selectedDate() !== day.date && day.outsideWindow"
            >
              @if (day.isToday) {
                {{ 'ui.dateStrip.today' | transloco }}
              } @else if (day.isTomorrow) {
                {{ 'ui.dateStrip.tomorrow' | transloco }}
              } @else {
                {{ day.weekdayLabel }}
              }
            </span>

            <span class="text-[1.3125rem] leading-6 font-extrabold tabular-nums">
              {{ day.dayNumber }}
            </span>

            @if (day.outsideWindow) {
              <span
                class="text-[0.75rem] leading-4 font-medium whitespace-nowrap"
                [class.text-surface/90]="selectedDate() === day.date"
                [class.text-muted]="selectedDate() !== day.date"
              >
                {{ 'ui.dateStrip.outsideWindow' | transloco }}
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
