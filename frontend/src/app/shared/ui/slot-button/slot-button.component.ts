import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { MoneyPipe } from '../../../core/pipes/money.pipe';

export type SlotButtonState = 'AVAILABLE' | 'SELECTED' | 'HELD' | 'TAKEN';

@Component({
  selector: 'app-slot-button',
  imports: [MoneyPipe, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      height: 100%;
      min-width: 0;
    }

    .slot-court {
      height: 100%;
      min-height: 4.125rem;
      min-width: 0;
      padding: 0.5rem 0.75rem;
      border: 0;
      border-radius: 0;
      text-align: left;
      display: flex;
      flex-direction: column;
      justify-content: center;
      width: 100%;
      overflow-wrap: break-word;
    }

    .slot-court--available {
      background-color: var(--color-sport);
      color: var(--color-surface);
      box-shadow:
        inset 0 0 0 5px var(--color-sport),
        inset 0 0 0 7px var(--color-surface);
      transition:
        background-color var(--motion-slot-sport) var(--motion-slot-delay) var(--motion-ease),
        box-shadow var(--motion-slot-sport) var(--motion-slot-delay) var(--motion-ease),
        color var(--motion-fast) var(--motion-ease);
    }

    .slot-court--available:hover {
      background-color: var(--color-sport-strong);
      box-shadow:
        inset 0 0 0 5px var(--color-sport-strong),
        inset 0 0 0 7px var(--color-surface);
      transition-delay: 0ms;
      transition-duration: var(--motion-fast);
    }

    .slot-court--selected {
      background-color: var(--color-ball);
      color: var(--color-ink);
      box-shadow:
        inset 0 0 0 5px var(--color-ball),
        inset 0 0 0 7px var(--color-ink);
      transition:
        background-color var(--motion-fast) var(--motion-ease),
        box-shadow var(--motion-fast) var(--motion-ease),
        color var(--motion-fast) var(--motion-ease);
    }

    .slot-court--unavailable {
      background-color: var(--color-taken);
      color: var(--color-muted);
      box-shadow: none;
      padding: 0.5rem 0.625rem;
    }

    .slot-court--taken {
      flex-direction: row;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
    }
  `,
  template: `
    @if (state() === 'AVAILABLE' || state() === 'SELECTED') {
      <button
        type="button"
        [attr.aria-pressed]="state() === 'SELECTED' ? 'true' : 'false'"
        [attr.aria-label]="ariaLabel() || null"
        (click)="selected.emit()"
        class="slot-court"
        [class.slot-court--available]="state() === 'AVAILABLE'"
        [class.slot-court--selected]="state() === 'SELECTED'"
        [class.bg-ball]="state() === 'SELECTED'"
      >
        @if (courtLabel() && timeLabel()) {
          <span class="sr-only">{{ timeLabel() }}, </span>
        }
        @if (primaryLabel()) {
          <span class="block min-w-0 text-small leading-[1.125rem] font-[550]">
            {{ primaryLabel() }}
          </span>
        }
        @if (priceCents() !== null && priceCents() !== undefined) {
          <strong class="block min-w-0 text-price">{{ priceCents() | money }}</strong>
        }
      </button>
    } @else if (state() === 'HELD') {
      <div class="slot-court slot-court--unavailable" aria-disabled="true">
        @if (primaryLabel()) {
          <span class="block min-w-0 text-small leading-[1.125rem] font-normal text-muted">
            {{ primaryLabel() }}
          </span>
        }
        <strong class="block min-w-0 text-[0.9375rem] leading-[1.3125rem] font-[650] text-muted">
          {{ 'ui.slot.held' | transloco }}
        </strong>
      </div>
    } @else {
      <div
        class="slot-court slot-court--unavailable slot-court--taken"
        aria-disabled="true"
      >
        <div class="min-w-0">
          @if (primaryLabel()) {
            <span class="block min-w-0 text-small leading-[1.125rem] font-normal text-muted">
              {{ primaryLabel() }}
            </span>
          }
          <strong class="block min-w-0 text-[0.9375rem] leading-[1.3125rem] font-[650] text-muted">
            {{ 'ui.slot.taken' | transloco }}
          </strong>
        </div>

        @if (showAlertAction()) {
          <button
            type="button"
            (click)="alertRequested.emit()"
            class="min-h-[2.75rem] max-w-full shrink-0 border-2 border-ink bg-surface px-3 py-1.5 text-small font-bold text-ink transition-colors duration-[var(--motion-fast)] hover:bg-ink hover:text-surface"
          >
            {{ 'ui.slot.notifyMe' | transloco }}
          </button>
        }
      </div>
    }
  `,
})
export class SlotButtonComponent {
  readonly timeLabel = input<string>('');
  readonly priceCents = input<number | null>(null);
  readonly courtLabel = input<string>('');
  readonly state = input<SlotButtonState>('AVAILABLE');
  readonly showAlertAction = input(false);
  readonly ariaLabel = input<string>('');

  readonly selected = output<void>();
  readonly alertRequested = output<void>();

  protected readonly primaryLabel = computed(() => this.courtLabel() || this.timeLabel());
}
