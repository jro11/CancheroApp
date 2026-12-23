import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '../../core/session/session.service';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { StatusTagComponent } from '../../shared/ui/status-tag/status-tag.component';

@Component({
  selector: 'app-admin-club-selector',
  imports: [RouterLink, TranslocoPipe, EmptyStateComponent, StatusTagComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div data-theme="admin" class="min-h-dvh bg-bg py-8 text-ink sm:py-12">
      <section class="court-container">
        @if (session.memberships().length === 0) {
          <app-empty-state
            [showPlan]="false"
            [title]="'admin.noClubsTitle' | transloco"
            [description]="'admin.noClubsDescription' | transloco"
          >
            <a
              routerLink="/clubes"
              class="inline-flex min-h-[2.75rem] items-center justify-center rounded-[var(--radius-ui)] bg-ink px-5 py-2.5 text-body font-bold text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
            >
              {{ 'admin.backToClubs' | transloco }}
            </a>
          </app-empty-state>
        } @else {
          <div class="space-y-6">
            <div>
              <h1 class="text-title text-ink">{{ 'admin.chooseClubTitle' | transloco }}</h1>
              <p class="mt-1 text-body text-muted">
                {{ 'admin.chooseClubDescription' | transloco }}
              </p>
            </div>

            <ul class="divide-y divide-line border border-line bg-surface">
              @for (membership of session.memberships(); track membership.clubId) {
                <li>
                  <a
                    [routerLink]="['/admin', membership.clubId, 'agenda']"
                    class="flex min-h-[4rem] items-center justify-between gap-4 px-5 py-4 text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg"
                  >
                    <div class="min-w-0">
                      <p class="text-title truncate text-ink">{{ membership.clubName }}</p>
                      <p class="text-small text-muted">/c/{{ membership.clubSlug }}</p>
                    </div>
                    <app-status-tag
                      [tone]="membership.role === 'OWNER' ? 'info' : 'neutral'"
                      [label]="'admin.roles.' + membership.role | transloco"
                    />
                  </a>
                </li>
              }
            </ul>
          </div>
        }
      </section>
    </div>
  `,
})
export class AdminClubSelectorComponent {
  protected readonly session = inject(SessionService);
  private readonly router = inject(Router);

  constructor() {
    effect(() => {
      const memberships = this.session.memberships();
      if (this.session.loaded() && memberships.length === 1) {
        void this.router.navigate(['/admin', memberships[0].clubId, 'agenda'], {
          replaceUrl: true,
        });
      }
    });
  }
}
