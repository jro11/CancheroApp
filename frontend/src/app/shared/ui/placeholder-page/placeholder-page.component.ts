import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { StatusTagComponent } from '../status-tag/status-tag.component';

export interface PlaceholderRouteData {
  readonly headingKey: string;
  readonly scope?: string;
}

@Component({
  selector: 'app-placeholder-page',
  imports: [TranslocoPipe, StatusTagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="court-container py-8 sm:py-12">
      <div class="border border-line bg-surface p-6 sm:p-8">
        <app-status-tag tone="info" [label]="'ui.placeholder.badge' | transloco" />
        <h1 class="mt-4 text-display text-ink">
          {{ headingKey | transloco }}
        </h1>
        <p class="mt-2 max-w-xl text-body text-muted">
          {{ 'ui.placeholder.description' | transloco }}
        </p>
      </div>
    </section>
  `,
})
export class PlaceholderPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly data = this.route.snapshot.data as Partial<PlaceholderRouteData>;

  protected readonly headingKey = this.data.headingKey ?? 'app.name';
}
