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
    class: 'max-w-full',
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
      <span class="inline-flex min-w-0 max-w-full flex-wrap items-center justify-center gap-2 break-words [hyphens:auto]">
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
      'inline-flex min-w-[2.75rem] max-w-full items-center justify-center gap-2 rounded-[var(--radius-ui)] transition-[background-color,border-color,color] duration-[var(--motion-fast)] ease-[var(--motion-ease)] select-none disabled:cursor-not-allowed disabled:opacity-55';

    const widthClass = this.fullWidth() ? 'w-full' : '';

    let sizeClass: string;
    if (this.size() === 'sm') {
      sizeClass = 'min-h-[2.75rem] px-3.5 py-2 text-small font-bold';
    } else if (this.variant() === 'primary') {
      sizeClass = 'min-h-[3.375rem] px-6 py-3 text-action';
    } else {
      sizeClass = 'min-h-[2.75rem] px-5 py-2.5 text-body font-bold';
    }

    let variantClass: string;
    switch (this.variant()) {
      case 'primary':
        variantClass =
          'border-0 bg-ink text-surface hover:bg-court-strong active:bg-court-strong';
        break;
      case 'secondary':
        variantClass =
          'border-2 border-ink bg-surface text-ink hover:bg-taken active:bg-line';
        break;
      case 'quiet':
        variantClass =
          'border-0 bg-transparent text-court underline decoration-2 underline-offset-4 hover:text-court-strong active:text-ink';
        break;
      case 'danger':
        variantClass =
          'border-0 bg-danger text-surface hover:opacity-90 active:opacity-85';
        break;
    }

    return [base, sizeClass, widthClass, variantClass].filter(Boolean).join(' ');
  });
}
