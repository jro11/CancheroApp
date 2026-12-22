import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type ButtonVariant = 'primary' | 'secondary' | 'quiet' | 'danger';
export type ButtonSize = 'md' | 'sm';

@Component({
  selector: 'app-button',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class.block]': 'fullWidth()',
    '[class.w-full]': 'fullWidth()',
    '[class.inline-block]': '!fullWidth()',
  },
  template: `
    <button
      [type]="type()"
      [disabled]="isDisabled()"
      [attr.aria-busy]="busy() ? 'true' : null"
      [attr.aria-label]="ariaLabel() || null"
      [class]="buttonClasses()"
    >
      @if (busy()) {
        <span
          aria-hidden="true"
          class="inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent"
        ></span>
      }
      <span class="inline-flex items-center justify-center gap-2">
        <ng-content />
      </span>
    </button>
  `,
})
export class ButtonComponent {
  readonly variant = input<ButtonVariant>('primary');
  readonly size = input<ButtonSize>('md');
  readonly type = input<'button' | 'submit' | 'reset'>('button');
  readonly disabled = input(false);
  readonly busy = input(false);
  readonly fullWidth = input(false);
  readonly ariaLabel = input<string>('');

  protected readonly isDisabled = computed(() => this.disabled() || this.busy());

  protected readonly buttonClasses = computed(() => {
    const base =
      'inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 rounded-[var(--radius-control)] font-semibold transition-[background-color,border-color,color] duration-[var(--motion-fast)] ease-[var(--motion-ease)] select-none disabled:cursor-not-allowed disabled:opacity-55';

    const sizeClass =
      this.size() === 'sm' ? 'px-3 py-2 text-[0.875rem] leading-5' : 'px-4 py-2.5 text-[1rem] leading-6';

    const widthClass = this.fullWidth() ? 'w-full' : '';

    let variantClass: string;
    switch (this.variant()) {
      case 'primary':
        variantClass =
          'border border-transparent bg-court text-surface hover:bg-court-strong active:bg-court-strong';
        break;
      case 'secondary':
        variantClass =
          'border border-control bg-surface text-ink hover:bg-bg active:bg-taken';
        break;
      case 'quiet':
        variantClass =
          'border border-transparent bg-transparent text-ink hover:bg-[var(--color-ink-hover)] active:bg-taken';
        break;
      case 'danger':
        variantClass =
          'border border-transparent bg-danger text-surface hover:opacity-90 active:opacity-85';
        break;
    }

    return [base, sizeClass, widthClass, variantClass].filter(Boolean).join(' ');
  });
}
