import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sport } from '../../../api/models/sport';
import { CourtPlanComponent } from '../court-plan/court-plan.component';

@Component({
  selector: 'app-empty-state',
  imports: [TranslocoPipe, CourtPlanComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex flex-col items-start gap-4 border-2 border-line bg-surface px-6 py-8 text-left sm:items-center sm:text-center"
    >
      @if (showPlan()) {
        <app-court-plan
          [sport]="sport()"
          [monochrome]="true"
          class="h-[4.5rem] w-[min(7.5rem,100%)] max-w-full shrink-0"
        />
      }

      <div class="w-full max-w-md min-w-0 space-y-1.5">
        @if (headingLevel() === 3) {
          <h3 class="text-title text-ink">
            {{ title() || ('ui.emptyDefaultTitle' | transloco) }}
          </h3>
        } @else {
          <h2 class="text-title text-ink">
            {{ title() || ('ui.emptyDefaultTitle' | transloco) }}
          </h2>
        }
        @if (description()) {
          <p class="text-body text-muted">{{ description() }}</p>
        }
      </div>

      <div class="mt-1 max-w-full empty:hidden">
        <ng-content />
      </div>
    </div>
  `,
})
export class EmptyStateComponent {
  readonly title = input<string>('');
  readonly description = input<string>('');
  readonly sport = input<Sport>('PADEL');
  readonly showPlan = input(true);
  readonly headingLevel = input<2 | 3>(2);
}
