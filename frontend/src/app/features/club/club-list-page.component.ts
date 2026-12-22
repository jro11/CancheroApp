import { ChangeDetectionStrategy, Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { Api } from '../../api/api';
import { listClubs } from '../../api/fn/clubs/list-clubs';
import { ClubSummary } from '../../api/models/club-summary';
import { isApiError } from '../../core/http/api-error';
import {
  EmptyStateComponent,
  ErrorStateComponent,
  MoneyPipe,
  SkeletonComponent,
} from '../../shared/ui';

type ViewState = 'loading' | 'error' | 'empty' | 'success';

@Component({
  selector: 'app-club-list-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MoneyPipe,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="court-container py-8 sm:py-12">
      <header class="border-b border-line pb-4">
        <h1 class="text-display text-ink">{{ 'club.list.heading' | transloco }}</h1>
        <p class="mt-2 text-body text-muted">{{ 'club.list.subtitle' | transloco }}</p>
      </header>

      <div class="mt-6">
        @switch (state()) {
          @case ('loading') {
            <app-skeleton
              variant="card"
              [count]="2"
              [label]="'club.list.loading' | transloco"
            />
          }

          @case ('error') {
            <app-error-state
              [title]="'club.list.errorTitle' | transloco"
              [message]="errorMessageKey() | transloco"
              (retry)="loadClubs()"
            />
          }

          @case ('empty') {
            <app-empty-state
              [title]="'club.list.emptyTitle' | transloco"
              [description]="'club.list.emptyDescription' | transloco"
            />
          }

          @case ('success') {
            <ul class="divide-y divide-line border border-line bg-surface">
              @for (club of clubs(); track club.id) {
                <li
                  class="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6"
                >
                  <div class="min-w-0 space-y-2">
                    <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <h2 class="text-title text-ink">{{ club.name }}</h2>
                      <span class="text-small text-muted">{{ club.city }}</span>
                    </div>

                    @if (club.sports.length > 0) {
                      <ul class="flex flex-wrap gap-2">
                        @for (sport of club.sports; track sport) {
                          <li class="border border-line bg-bg px-2 py-0.5 text-small text-ink">
                            {{ ('club.sports.' + sport) | transloco }}
                          </li>
                        }
                      </ul>
                    }
                  </div>

                  <div
                    class="flex flex-wrap items-center justify-between gap-4 sm:shrink-0 sm:justify-end"
                  >
                    @if (club.fromPriceCents !== null) {
                      <div class="flex items-baseline gap-2">
                        <span class="text-small text-muted">
                          {{ 'club.list.fromPrice' | transloco }}
                        </span>
                        <span class="text-slot text-ink">
                          {{ club.fromPriceCents | money }}
                        </span>
                      </div>
                    }

                    <a
                      [routerLink]="['/c', club.slug]"
                      class="inline-flex min-h-[44px] items-center justify-center rounded-[var(--radius-control)] border border-control bg-surface px-4 text-small font-semibold text-court no-underline transition-colors duration-[var(--motion-fast)] hover:border-court hover:bg-court-tint"
                    >
                      {{ 'club.list.viewTimes' | transloco }}
                    </a>
                  </div>
                </li>
              }
            </ul>
          }
        }
      </div>
    </section>
  `,
})
export class ClubListPageComponent implements OnInit {
  private readonly api = inject(Api);

  protected readonly state = signal<ViewState>('loading');
  protected readonly clubs = signal<readonly ClubSummary[]>([]);
  protected readonly errorMessageKey = signal('club.list.errorDescription');

  private requestId = 0;

  ngOnInit(): void {
    void this.loadClubs();
  }

  protected async loadClubs(): Promise<void> {
    const currentRequest = ++this.requestId;
    this.state.set('loading');

    try {
      const items = await this.api.invoke(listClubs);
      if (currentRequest !== this.requestId) {
        return;
      }
      this.clubs.set(items);
      this.state.set(items.length === 0 ? 'empty' : 'success');
    } catch (error: unknown) {
      if (currentRequest !== this.requestId) {
        return;
      }
      this.errorMessageKey.set(
        isApiError(error) && error.code === 'NETWORK_ERROR'
          ? 'errors.network'
          : 'club.list.errorDescription',
      );
      this.state.set('error');
    }
  }
}
