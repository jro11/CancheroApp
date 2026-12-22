import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-empty-state',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-start gap-3 border border-line bg-surface px-6 py-8 text-left sm:items-center sm:text-center"
    >
      <svg
        aria-hidden="true"
        class="h-10 w-10 text-muted"
        viewBox="0 0 40 40"
        fill="none"
      >
        <rect x="3" y="7" width="34" height="26" stroke="currentColor" stroke-width="1.5" />
        <line x1="20" y1="7" x2="20" y2="33" stroke="currentColor" stroke-width="1.5" />
        <line x1="11" y1="7" x2="11" y2="33" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2" />
        <line x1="29" y1="7" x2="29" y2="33" stroke="currentColor" stroke-width="1" stroke-dasharray="2 2" />
      </svg>

      <div class="max-w-md space-y-1">
        <h3 class="type-title text-ink">
          {{ title() || ('ui.emptyDefaultTitle' | transloco) }}
        </h3>
        @if (description()) {
          <p class="type-body text-muted">{{ description() }}</p>
        }
      </div>

      <div class="mt-1 empty:hidden">
        <ng-content />
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input<string>('');
  readonly description = input<string>('');
}
