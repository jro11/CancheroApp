import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="court-container py-12 sm:py-16">
      <div class="border-2 border-ink bg-surface p-8">
        <p class="text-hour text-muted">404</p>
        <h1 class="mt-2 text-title text-ink">
          {{ 'notFound.heading' | transloco }}
        </h1>
        <p class="mt-2 max-w-md text-body text-muted">
          {{ 'notFound.description' | transloco }}
        </p>
        <div class="mt-6">
          <a
            routerLink="/clubes"
            class="inline-flex min-h-[3.375rem] items-center justify-center bg-ink px-6 py-3 text-action text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
          >
            {{ 'notFound.action' | transloco }}
          </a>
        </div>
      </div>
    </section>
  `,
})
export class NotFoundComponent {}
