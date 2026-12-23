import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-error-state',
  imports: [ButtonComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="alert"
      class="flex h-full flex-col items-start justify-center gap-4 border-2 border-line border-l-4 border-l-danger bg-surface px-6 py-6"
    >
      <div class="w-full min-w-0 space-y-1">
        @if (headingLevel() === 3) {
          <h3 class="text-title text-ink">
            {{ title() || ('ui.errorDefaultTitle' | transloco) }}
          </h3>
        } @else {
          <h2 class="text-title text-ink">
            {{ title() || ('ui.errorDefaultTitle' | transloco) }}
          </h2>
        }
        @if (message()) {
          <p class="text-body text-muted">{{ message() }}</p>
        }
      </div>

      @if (showRetry()) {
        <app-button variant="secondary" (click)="retry.emit()">
          {{ retryLabel() || ('ui.retry' | transloco) }}
        </app-button>
      }
    </div>
  `,
})
export class ErrorStateComponent {
  readonly title = input<string>('');
  readonly message = input<string>('');
  readonly retryLabel = input<string>('');
  readonly showRetry = input(true);
  readonly headingLevel = input<2 | 3>(2);

  readonly retry = output<void>();
}
