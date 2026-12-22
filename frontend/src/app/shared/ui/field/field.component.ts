import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

let nextFieldId = 0;

@Component({
  selector: 'app-field',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex flex-col gap-1.5">
      <div class="flex items-baseline justify-between gap-2">
        <label [for]="controlId()" class="type-small font-semibold text-ink">
          {{ label() }}
          @if (required()) {
            <span class="text-danger" aria-hidden="true">*</span>
            <span class="sr-only"> ({{ 'ui.required' | transloco }})</span>
          }
        </label>
        <ng-content select="[field-label-extra]" />
      </div>

      <ng-content />

      @if (error()) {
        <p [id]="errorId()" role="alert" class="type-small font-medium text-danger">
          {{ error() }}
        </p>
      } @else if (help()) {
        <p [id]="helpId()" class="type-small text-muted">
          {{ help() }}
        </p>
      }
    </div>
  `,
})
export class FieldComponent {
  private readonly generatedId = `canchero-field-${++nextFieldId}`;

  readonly label = input.required<string>();
  readonly forId = input<string>('');
  readonly help = input<string>('');
  readonly error = input<string>('');
  readonly required = input(false);

  readonly controlId = computed(() => this.forId() || this.generatedId);
  readonly helpId = computed(() => `${this.controlId()}-help`);
  readonly errorId = computed(() => `${this.controlId()}-error`);
  readonly hasError = computed(() => Boolean(this.error()));

  readonly describedBy = computed(() => {
    if (this.error()) {
      return this.errorId();
    }
    if (this.help()) {
      return this.helpId();
    }
    return null;
  });
}
