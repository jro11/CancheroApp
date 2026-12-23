import { computed, Directive, inject, input } from '@angular/core';
import { FieldComponent } from '../field/field.component';

@Directive({
  selector: 'input[appInput], textarea[appInput]',
  host: {
    '[attr.id]': 'resolvedId()',
    '[attr.aria-describedby]': 'resolvedDescribedBy()',
    '[attr.aria-invalid]': 'isInvalid() ? "true" : null',
    '[attr.required]': 'isRequired() ? "" : null',
    '[class]': 'hostClasses()',
  },
})
export class InputDirective {
  private readonly field = inject(FieldComponent, { optional: true });

  readonly id = input<string>('');
  readonly invalid = input<boolean | undefined>(undefined);
  readonly required = input<boolean | undefined>(undefined);

  protected readonly resolvedId = computed(() => this.id() || this.field?.controlId() || null);
  protected readonly resolvedDescribedBy = computed(() => this.field?.describedBy() ?? null);
  protected readonly isInvalid = computed(() =>
    this.field ? this.field.hasError() : (this.invalid() ?? false),
  );
  protected readonly isRequired = computed(() => this.required() ?? this.field?.required() ?? false);

  protected readonly hostClasses = computed(() => {
    const borderClass = this.isInvalid()
      ? 'border-danger focus:border-danger'
      : 'border-control focus:border-ink';

    return [
      'block w-full min-h-[2.75rem] rounded-[var(--radius-ui)] border-2 bg-surface px-3 py-2 text-body text-ink placeholder:text-muted',
      'transition-[border-color,background-color] duration-[var(--motion-fast)] ease-[var(--motion-ease)]',
      'disabled:cursor-not-allowed disabled:bg-taken disabled:text-muted',
      borderClass,
    ].join(' ');
  });
}
