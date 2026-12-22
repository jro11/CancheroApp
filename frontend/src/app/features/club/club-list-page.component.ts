import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, translateSignal } from '@jsverse/transloco';
import { Api } from '../../api/api';
import { listClubs } from '../../api/fn/clubs/list-clubs';
import { ClubSummary } from '../../api/models/club-summary';
import { Sport } from '../../api/models/sport';
import { isApiError } from '../../core/http/api-error';
import { PlayerLayoutService } from '../../shared/layouts/player-layout/player-layout.service';
import {
  CourtPlanComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  MoneyPipe,
  PageHeroComponent,
  SkeletonComponent,
  SportTabsComponent,
} from '../../shared/ui';

type ViewState = 'loading' | 'error' | 'empty' | 'success';

const SPORT_ORDER: readonly Sport[] = ['PADEL', 'FOOTBALL_5', 'TENNIS'];

@Component({
  selector: 'app-club-list-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MoneyPipe,
    PageHeroComponent,
    SportTabsComponent,
    CourtPlanComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero [title]="'club.list.heading' | transloco" />

    <section class="court-container pt-[1.125rem] pb-12">
      @if (availableSports().length > 0) {
        <app-sport-tabs
          [sports]="availableSports()"
          [showAll]="true"
          [selected]="selectedSport()"
          (selectedChange)="onSportSelected($event)"
        />
      }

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
              (retry)="loadClubs(selectedSport())"
            />
          }

          @case ('empty') {
            <app-empty-state
              [sport]="selectedSport() ?? 'PADEL'"
              [title]="
                (selectedSport() ? 'club.list.emptySportTitle' : 'club.list.emptyTitle') | transloco
              "
              [description]="
                (selectedSport()
                  ? 'club.list.emptySportDescription'
                  : 'club.list.emptyDescription') | transloco
              "
            />
          }

          @case ('success') {
            <ul class="grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-x-6 gap-y-9">
              @for (club of clubs(); track club.id) {
                <li class="min-w-0">
                  <a
                    [routerLink]="['/c', club.slug]"
                    class="group block text-ink no-underline"
                  >
                    @if (club.sports.length > 0) {
                      <div class="flex gap-1" aria-hidden="true">
                        @for (sport of club.sports; track sport) {
                          <app-court-plan
                            [sport]="sport"
                            class="h-[10.625rem] flex-1"
                          />
                        }
                      </div>
                    }

                    <h2
                      class="mt-3.5 mb-1 text-title text-ink transition-colors duration-[var(--motion-fast)] group-hover:text-court"
                    >
                      {{ club.name }}
                    </h2>

                    <p class="text-body text-muted">
                      {{ clubSummaryLine(club) }}
                    </p>

                    @if (club.fromPriceCents !== null) {
                      <p class="text-body font-bold text-ink">
                        {{ 'club.list.fromPrice' | transloco: { price: (club.fromPriceCents | money) } }}
                      </p>
                    }
                  </a>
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
  private readonly layout = inject(PlayerLayoutService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly padelLabel = translateSignal('sports.PADEL', {}, 'club');
  private readonly football5Label = translateSignal('sports.FOOTBALL_5', {}, 'club');
  private readonly tennisLabel = translateSignal('sports.TENNIS', {}, 'club');
  private readonly andLabel = translateSignal('list.and', {}, 'club');

  protected readonly state = signal<ViewState>('loading');
  protected readonly clubs = signal<readonly ClubSummary[]>([]);
  protected readonly availableSports = signal<readonly Sport[]>([]);
  protected readonly selectedSport = signal<Sport | null>(null);
  protected readonly errorMessageKey = signal('club.list.errorDescription');

  private requestId = 0;

  constructor() {
    this.layout.setHeaderTone('court');
    this.destroyRef.onDestroy(() => {
      this.layout.reset();
    });
  }

  ngOnInit(): void {
    void this.loadClubs(null);
  }

  protected onSportSelected(sport: Sport | null): void {
    this.selectedSport.set(sport);
    void this.loadClubs(sport);
  }

  protected async loadClubs(sport: Sport | null): Promise<void> {
    const currentRequest = ++this.requestId;
    this.state.set('loading');

    try {
      const items = sport
        ? await this.api.invoke(listClubs, { sport })
        : await this.api.invoke(listClubs);

      if (currentRequest !== this.requestId) {
        return;
      }

      if (sport === null) {
        const present = new Set<Sport>();
        for (const club of items) {
          for (const s of club.sports) {
            present.add(s);
          }
        }
        this.availableSports.set(SPORT_ORDER.filter((s) => present.has(s)));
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

  protected clubSummaryLine(club: ClubSummary): string {
    if (club.sports.length === 0) {
      return club.city;
    }

    const sportLabels: Record<Sport, string> = {
      PADEL: this.padelLabel(),
      FOOTBALL_5: this.football5Label(),
      TENNIS: this.tennisLabel(),
    };

    const labels = club.sports.map((sport, index) => {
      const translated = sportLabels[sport];
      return index === 0 ? translated : translated.toLowerCase();
    });

    if (labels.length === 1) {
      return `${club.city}. ${labels[0]}`;
    }

    const conjunction = this.andLabel();
    const head = labels.slice(0, -1).join(', ');
    const last = labels[labels.length - 1];
    return `${club.city}. ${head} ${conjunction} ${last}`;
  }
}
