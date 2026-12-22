import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '../../../core/pipes/money.pipe';

export type SlotButtonState = 'AVAILABLE' | 'SELECTED' | 'HELD' | 'TAKEN';

@Component({
  selector: 'app-slot-button',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (state() === 'AVAILABLE' || state() === 'SELECTED') {
      <button
        type="button"
        [attr.aria-pressed]="state() === 'SELECTED' ? 'true' : 'false'"
        [attr.aria-label]="ariaLabel() || null"
        (click)="selected.emit()"
        class="flex min-h-[56px] w-full flex-col items-start justify-center gap-0.5 rounded-[var(--radius-control)] px-3 py-2 text-left transition-[background-color,border-color,color] duration-[var(--motion-fast)] ease-[var(--motion-ease)]"
        [class.border]="state() === 'AVAILABLE'"
        [class.border-control]="state() === 'AVAILABLE'"
        [class.bg-surface]="state() === 'AVAILABLE'"
        [class.text-ink]="true"
        [class.hover:border-court]="state() === 'AVAILABLE'"
        [class.hover:bg-court-tint]="state() === 'AVAILABLE'"
        [class.border-2]="state() === 'SELECTED'"
        [class.border-ink]="state() === 'SELECTED'"
        [class.bg-ball]="state() === 'SELECTED'"
      >
        <span class="flex w-full items-baseline justify-between gap-2">
          <span class="text-slot text-ink">{{ timeLabel() }}</span>
          @if (priceCents() !== null && priceCents() !== undefined) {
            <span class="text-slot text-ink">{{ priceCents() | money }}</span>
          }
        </span>
        @if (courtLabel()) {
          <span class="text-small text-ink/80">{{ courtLabel() }}</span>
        }
      </button>
    } @else if (state() === 'HELD') {
      <div
        class="flex min-h-[56px] w-full flex-col items-start justify-center gap-0.5 rounded-[var(--radius-control)] border border-warn/40 bg-held px-3 py-2 text-left text-warn"
        aria-disabled="true"
      >
        <span class="flex w-full items-baseline justify-between gap-2">
          <span class="text-slot text-warn">{{ timeLabel() }}</span>
          <span class="text-small font-semibold text-warn">
            {{ 'ui.slot.held' | transloco }}
          </span>
        </span>
        @if (courtLabel()) {
          <span class="text-small text-warn">{{ courtLabel() }}</span>
        }
      </div>
    } @else {
      <div
        class="flex min-h-[56px] w-full flex-wrap items-center justify-between gap-2 rounded-[var(--radius-control)] border border-line bg-taken px-3 py-2 text-left text-muted"
        aria-disabled="true"
      >
        <div class="flex min-w-0 flex-col gap-0.5">
          <span class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span class="text-slot text-muted line-through decoration-1">{{ timeLabel() }}</span>
            <span class="text-small font-medium text-muted">
              {{ 'ui.slot.taken' | transloco }}
            </span>
          </span>
          @if (courtLabel()) {
            <span class="text-small text-muted">{{ courtLabel() }}</span>
          }
        </div>

        @if (showAlertAction()) {
          <button
            type="button"
            (click)="alertRequested.emit()"
            class="min-h-[44px] shrink-0 rounded-[var(--radius-control)] border border-control bg-surface px-3 py-1.5 text-small font-semibold text-court transition-colors duration-[var(--motion-fast)] hover:border-court hover:bg-court-tint"
          >
            {{ 'ui.slot.notifyMe' | transloco }}
          </button>
        }
      </div>
    }
  `,
})
export class SlotButtonComponent {
  readonly timeLabel = input.required<string>();
  readonly priceCents = input<number | null>(null);
  readonly courtLabel = input<string>('');
  readonly state = input<SlotButtonState>('AVAILABLE');
  readonly showAlertAction = input(false);
  readonly ariaLabel = input<string>('');

  readonly selected = output<void>();
  readonly alertRequested = output<void>();
}
