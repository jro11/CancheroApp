import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

@Component({
  selector: 'app-booking-bar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block',
    '[class.sticky]': 'sticky()',
    '[class.bottom-0]': 'sticky()',
    '[class.z-20]': 'sticky()',
  },
  template: `
    <div
      class="flex flex-wrap items-center gap-3 bg-ball p-4 text-ink"
      role="region"
      [attr.aria-label]="ariaLabel() || null"
    >
      <div class="min-w-0 max-w-full flex-[1_1_min(12.5rem,100%)] break-words" aria-live="polite">
        <strong class="block text-lead text-ink">{{ summary() }}</strong>
        @if (detail()) {
          <span class="block text-[0.9375rem] leading-[1.3125rem] font-[550] text-ink">
            {{ detail() }}
          </span>
        }
      </div>

      @if (actionLabel()) {
        <button
          type="button"
          [disabled]="disabled() || busy()"
          [attr.aria-busy]="busy() ? 'true' : null"
          (click)="action.emit()"
          class="inline-flex min-h-[3.375rem] min-w-0 max-w-full flex-[1_1_min(12.5rem,100%)] items-center justify-center gap-2 border-0 bg-ink px-6 py-3 text-action break-words text-surface transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)] hover:bg-court-strong active:bg-court-strong disabled:cursor-not-allowed disabled:opacity-55 sm:flex-none"
        >
          @if (busy()) {
            <span
              aria-hidden="true"
              class="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
            ></span>
          }
          <span>{{ actionLabel() }}</span>
        </button>
      }
    </div>
  `,
})
export class BookingBarComponent {
  readonly summary = input.required<string>();
  readonly detail = input<string>('');
  readonly actionLabel = input<string>('');
  readonly ariaLabel = input<string>('');
  readonly sticky = input(true);
  readonly busy = input(false);
  readonly disabled = input(false);

  readonly action = output<void>();
}
