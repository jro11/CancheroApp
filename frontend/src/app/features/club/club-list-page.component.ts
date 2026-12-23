import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, translateSignal } from '@jsverse/transloco';
import { Api } from '../../api/api';
import { listClubs, ListClubs$Params } from '../../api/fn/clubs/list-clubs';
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
  SelectComponent,
  SelectOption,
  SkeletonComponent,
  SPORT_ORDER,
  SportTabsComponent,
} from '../../shared/ui';

type ViewState = 'loading' | 'error' | 'empty' | 'success';

@Component({
  selector: 'app-club-list-page',
  imports: [
    RouterLink,
    TranslocoPipe,
    MoneyPipe,
    PageHeroComponent,
    SportTabsComponent,
    SelectComponent,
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

      @if (availableCities().length > 1) {
        <div class="mt-4 max-w-xs">
          <app-select
            [options]="cityOptions()"
            [value]="selectedCity() ?? ''"
            [ariaLabel]="'club.list.cityFilterLabel' | transloco"
            (valueChange)="onCitySelected($event)"
          />
        </div>
      }

      <div class="mt-5">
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
              (retry)="loadClubs(selectedSport(), selectedCity())"
            />
          }

          @case ('empty') {
            <app-empty-state
              [sport]="selectedSport() ?? 'PADEL'"
              [title]="emptyTitleKey() | transloco"
              [description]="emptyDescriptionKey() | transloco"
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
                      <h2
                        class="club-card-name text-surface"
                        [class.club-card-name--long]="club.name.length > 18"
                      >
                        {{ club.name }}
                      </h2>

                      <p class="mt-2 text-[0.9375rem] leading-5 font-[550] text-surface">
                        {{ clubSummaryLine(club) }}
                      </p>

                      @if (club.fromPriceCents !== null) {
                        <p class="mt-1.5 text-[0.9375rem] leading-5 font-extrabold text-surface">
                          {{ 'club.list.fromPrice' | transloco: { price: (club.fromPriceCents | money) } }}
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
  private readonly allCitiesLabel = translateSignal('list.allCities', {}, 'club');

  protected readonly state = signal<ViewState>('loading');
  protected readonly clubs = signal<readonly ClubSummary[]>([]);
  protected readonly availableSports = signal<readonly Sport[]>([]);
  protected readonly availableCities = signal<readonly string[]>([]);
  protected readonly selectedSport = signal<Sport | null>(null);
  protected readonly selectedCity = signal<string | null>(null);
  protected readonly errorMessageKey = signal('club.list.errorDescription');

  protected readonly cityOptions = computed<readonly SelectOption<string>[]>(() => [
    { value: '', label: this.allCitiesLabel() },
    ...this.availableCities().map((city) => ({ value: city, label: city })),
  ]);

  protected readonly emptyTitleKey = computed(() => {
    if (this.selectedCity()) {
      return 'club.list.emptyFilterTitle';
    }
    return this.selectedSport() ? 'club.list.emptySportTitle' : 'club.list.emptyTitle';
  });

  protected readonly emptyDescriptionKey = computed(() => {
    if (this.selectedCity()) {
      return 'club.list.emptyFilterDescription';
    }
    return this.selectedSport() ? 'club.list.emptySportDescription' : 'club.list.emptyDescription';
  });

  private requestId = 0;

  constructor() {
    this.layout.setHeaderTone('court');
    this.destroyRef.onDestroy(() => {
      this.layout.reset();
    });
  }

  ngOnInit(): void {
    void this.loadClubs(null, null);
  }

  protected onSportSelected(sport: Sport | null): void {
    this.selectedSport.set(sport);
    void this.loadClubs(sport, this.selectedCity());
  }

  protected onCitySelected(cityValue: string | null): void {
    const normalized = cityValue && cityValue.trim().length > 0 ? cityValue.trim() : null;
    if (normalized === this.selectedCity()) {
      return;
    }
    this.selectedCity.set(normalized);
    void this.loadClubs(this.selectedSport(), normalized);
  }

  protected async loadClubs(sport: Sport | null, city: string | null): Promise<void> {
    const currentRequest = ++this.requestId;
    this.state.set('loading');

    try {
      const params: ListClubs$Params = {};
      if (sport) {
        params.sport = sport;
      }
      if (city) {
        params.city = city;
      }
      const hasParams = Object.keys(params).length > 0;
      const items = hasParams
        ? await this.api.invoke(listClubs, params)
        : await this.api.invoke(listClubs);

      if (currentRequest !== this.requestId) {
        return;
      }

      if (sport === null && city === null) {
        const presentSports = new Set<Sport>();
        const presentCities = new Set<string>();
        for (const club of items) {
          for (const s of club.sports) {
            presentSports.add(s);
          }
          const trimmedCity = club.city.trim();
          if (trimmedCity) {
            presentCities.add(trimmedCity);
          }
        }
        this.availableSports.set(SPORT_ORDER.filter((s) => presentSports.has(s)));
        this.availableCities.set(
          Array.from(presentCities).sort((a, b) => a.localeCompare(b, 'es')),
        );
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

  protected displayedSports(club: ClubSummary): readonly Sport[] {
    const ordered = SPORT_ORDER.filter((s) => club.sports.includes(s));
    const active = this.selectedSport();
    if (active && ordered.includes(active)) {
      return [active];
    }
    return ordered.length > 0 ? ordered : ['PADEL'];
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
