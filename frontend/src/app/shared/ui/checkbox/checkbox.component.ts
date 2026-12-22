import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';

let nextCheckboxId = 0;

@Component({
  selector: 'app-checkbox',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label
      [for]="inputId()"
      class="inline-flex min-h-[44px] cursor-pointer items-start gap-3 py-2 select-none"
      [class.cursor-not-allowed]="disabled()"
      [class.opacity-60]="disabled()"
    >
      <span class="relative mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
        <input
          type="checkbox"
          [id]="inputId()"
          [checked]="checked()"
          [indeterminate]="indeterminate()"
          [disabled]="disabled()"
          [attr.aria-describedby]="help() ? helpId() : null"
          (change)="onChange($event)"
          class="peer h-5 w-5 cursor-pointer appearance-none rounded-[var(--radius-control)] border border-control bg-surface transition-[background-color,border-color] duration-[var(--motion-fast)] checked:border-court checked:bg-court disabled:cursor-not-allowed"
        />
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          class="pointer-events-none absolute h-3.5 w-3.5 text-surface opacity-0 transition-opacity duration-[var(--motion-fast)] peer-checked:opacity-100"
        >
          <path
            d="M3 8.5L6.5 12L13 4.5"
            stroke="currentColor"
            stroke-width="2.2"
            stroke-linecap="square"
          />
        </svg>
      </span>
      <span class="flex flex-col gap-0.5">
        <span class="type-body text-ink">{{ label() }}</span>
        @if (help()) {
          <span [id]="helpId()" class="type-small text-muted">{{ help() }}</span>
        }
      </span>
    </label>
  `,
})
export class CheckboxComponent {
  private readonly uid = ++nextCheckboxId;

  readonly id = input<string>('');
  readonly label = input.required<string>();
  readonly help = input<string>('');
  readonly checked = model(false);
  readonly indeterminate = input(false);
  readonly disabled = input(false);

  protected readonly inputId = computed(() => this.id() || `canchero-checkbox-${this.uid}`);
  protected readonly helpId = computed(() => `${this.inputId()}-help`);

  protected onChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    this.checked.set(target.checked);
  }
}
