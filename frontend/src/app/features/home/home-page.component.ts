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
  CourtSceneComponent,
  EmptyStateComponent,
  ErrorStateComponent,
  MoneyPipe,
  PageHeroComponent,
  SkeletonComponent,
  SPORT_ORDER,
} from '../../shared/ui';

type ViewState = 'loading' | 'error' | 'empty' | 'success';

@Component({
  selector: 'app-home-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MoneyPipe,
    PageHeroComponent,
    CourtSceneComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    .club-card {
      position: relative;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      align-items: stretch;
      height: 100%;
      width: 100%;
      color: var(--color-surface);
      text-decoration: none;
      overflow: hidden;
    }

    .club-card-pic {
      display: flex;
      height: 272px;
      overflow: hidden;
      flex-shrink: 0;
    }

    .club-card-pane {
      position: relative;
      flex: 1;
      min-width: 0;
      overflow: hidden;
    }

    .club-card-pane + .club-card-pane {
      border-left: 6px solid var(--color-surface);
    }

    .club-card-scene {
      position: absolute;
      left: 0;
      top: 0;
      width: 100%;
      height: 388px;
    }

    .club-card-floor {
      display: flex;
      position: absolute;
      inset: 271px 0 0;
    }

    .club-card-floor-pane {
      flex: 1;
      min-width: 0;
    }

    .club-card-floor-pane[data-floor-sport='PADEL'] {
      background-color: var(--color-court);
    }

    .club-card-floor-pane[data-floor-sport='FOOTBALL_5'] {
      background-color: var(--color-art-turf-floor);
    }

    .club-card-floor-pane[data-floor-sport='TENNIS'] {
      background-color: var(--color-clay);
    }

    .club-card-body {
      position: relative;
      flex: 1;
      border-top: 6px solid var(--color-surface);
      padding: 0.875rem 1rem 1.125rem;
      min-height: 8.25rem;
    }

    .club-card-name {
      margin: 0;
      font-size: 2rem;
      line-height: 0.92;
      font-weight: 900;
      font-stretch: 122%;
      font-variation-settings: 'wdth' 122;
      letter-spacing: -0.02em;
      overflow-wrap: break-word;
    }

    .club-card-name--long {
      font-size: 1.5625rem;
      line-height: 0.96;
    }
  `,
  template: `
    <app-page-hero
      [title]="'home.heading' | transloco"
      [subtitle]="'home.subtitle' | transloco"
    >
      <a
        routerLink="/clubes"
        class="inline-flex min-h-[3.375rem] items-center justify-center bg-surface px-6 py-3 text-action text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-taken"
      >
        {{ 'home.browseClubs' | transloco }}
      </a>
    </app-page-hero>

    <section class="court-container pt-8 pb-10">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2 border-b-[3px] border-ink pb-3">
        <h2 class="min-w-0 max-w-full break-words text-title text-ink">
          {{ 'home.clubsSectionTitle' | transloco }}
        </h2>
        <a
          routerLink="/clubes"
          class="max-w-full break-words text-body font-bold text-court underline decoration-2 underline-offset-4 hover:text-court-strong"
        >
          {{ 'home.seeAllClubs' | transloco }}
        </a>
      </div>

      <div class="mt-6">
        @switch (state()) {
          @case ('loading') {
            <app-skeleton
              variant="card"
              [count]="2"
              [label]="'home.clubsLoading' | transloco"
            />
          }

          @case ('error') {
            <app-error-state
              [title]="'home.clubsErrorTitle' | transloco"
              [message]="errorMessageKey() | transloco"
              (retry)="loadClubs()"
            />
          }

          @case ('empty') {
            <app-empty-state
              sport="PADEL"
              [title]="'home.clubsEmptyTitle' | transloco"
              [description]="'home.clubsEmptyDescription' | transloco"
            />
          }

          @case ('success') {
            <ul
              class="grid grid-cols-[repeat(auto-fill,minmax(min(18.125rem,100%),1fr))] gap-[1.125rem]"
            >
              @for (club of clubs(); track club.id) {
                @let shownSports = displayedSports(club);
                <li class="min-w-0">
                  <a [routerLink]="['/c', club.slug]" class="club-card">
                    <span class="club-card-pic" aria-hidden="true">
                      @for (sport of shownSports; track sport) {
                        <span class="club-card-pane">
                          <app-court-scene
                            [sport]="sport"
                            [panesCount]="shownSports.length"
                            class="club-card-scene"
                          />
                        </span>
                      }
                    </span>

                    <span class="club-card-floor" aria-hidden="true">
                      @for (sport of shownSports; track sport) {
                        <span class="club-card-floor-pane" [attr.data-floor-sport]="sport"></span>
                      }
                    </span>

                    <div class="club-card-body">
                      <h3
                        class="club-card-name text-surface"
                        [class.club-card-name--long]="club.name.length > 18"
                      >
                        {{ club.name }}
                      </h3>

                      <p class="mt-2 text-[0.9375rem] leading-5 font-[550] text-surface">
                        {{ clubSummaryLine(club) }}
                      </p>

                      @if (club.fromPriceCents !== null) {
                        <p class="mt-1.5 text-[0.9375rem] leading-5 font-extrabold text-surface">
                          {{ 'home.fromPrice' | transloco: { price: (club.fromPriceCents | money) } }}
                        </p>
                      }
                    </div>
                  </a>
                </li>
              }
            </ul>
          }
        }
      </div>

      <aside
        class="mt-10 flex flex-wrap items-center justify-between gap-4 border-t-[3px] border-ink pt-6"
      >
        <div class="min-w-0">
          <h2 class="text-lead text-ink">{{ 'home.regretBannerTitle' | transloco }}</h2>
          <p class="mt-1 text-body text-muted">{{ 'home.regretBannerBody' | transloco }}</p>
        </div>

        <a
          routerLink="/arrepentimiento"
          class="inline-flex min-h-[2.75rem] max-w-full items-center justify-center border-2 border-ink bg-surface px-5 py-2.5 text-center text-body font-bold break-words text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-taken"
        >
          {{ 'home.regretBannerLink' | transloco }}
        </a>
      </aside>
    </section>
  `,
})
export class HomePageComponent implements OnInit {
  private readonly api = inject(Api);
  private readonly layout = inject(PlayerLayoutService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly padelLabel = translateSignal('sports.PADEL', {}, 'home');
  private readonly football5Label = translateSignal('sports.FOOTBALL_5', {}, 'home');
  private readonly tennisLabel = translateSignal('sports.TENNIS', {}, 'home');
  private readonly andLabel = translateSignal('and', {}, 'home');

  protected readonly state = signal<ViewState>('loading');
  protected readonly clubs = signal<readonly ClubSummary[]>([]);
  protected readonly errorMessageKey = signal('home.clubsErrorDescription');

  private requestId = 0;

  constructor() {
    this.layout.setHeaderTone('court');
    this.destroyRef.onDestroy(() => {
      this.layout.reset();
    });
  }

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
          : 'home.clubsErrorDescription',
      );
      this.state.set('error');
    }
  }

  protected displayedSports(club: ClubSummary): readonly Sport[] {
    const ordered = SPORT_ORDER.filter((s) => club.sports.includes(s));
    return ordered.length > 0 ? ordered : ['PADEL'];
  }

  protected clubSummaryLine(club: ClubSummary): string {
    const labels = this.displayedSports(club).map((sport) => this.sportLabel(sport));
    const joined = this.joinSports(labels);
    return `${club.city}. ${joined}`;
  }

  private sportLabel(sport: Sport): string {
    switch (sport) {
      case 'PADEL':
        return this.padelLabel();
      case 'FOOTBALL_5':
        return this.football5Label();
      case 'TENNIS':
        return this.tennisLabel();
    }
  }

  private joinSports(labels: readonly string[]): string {
    if (labels.length === 0) {
      return '';
    }
    if (labels.length === 1) {
      return labels[0];
    }
    const lowered = [labels[0], ...labels.slice(1).map((label) => label.toLowerCase())];
    const head = lowered.slice(0, -1).join(', ');
    const last = lowered[lowered.length - 1];
    return `${head} ${this.andLabel()} ${last}`;
  }
}
