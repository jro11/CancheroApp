import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Sport } from '../../../api/models/sport';
import { CourtSceneComponent, SPORT_ORDER } from '../court-scene/court-scene.component';

const FLOOR_GRADIENT: Record<Sport, string> = {
  PADEL: 'linear-gradient(90deg, var(--color-art-floor) 50%, var(--color-art-floor-light) 50%)',
  FOOTBALL_5:
    'linear-gradient(90deg, var(--color-art-turf-floor) 50%, var(--color-art-turf-floor-light) 50%)',
  TENNIS:
    'linear-gradient(90deg, var(--color-art-clay-floor) 50%, var(--color-art-clay-floor-light) 50%)',
};

let nextClubHeroId = 0;

@Component({
  selector: 'app-club-hero',
  imports: [CourtSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      height: 100%;
    }

    .club-hero {
      position: relative;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      justify-content: flex-start;
      height: 100%;
      min-height: 24.375rem;
      padding: 1rem 1.25rem 1.25rem;
      color: var(--color-surface);
    }

    /*
     * The near line (y=560 / 800 = 70%) always falls at 70% of the picture's height.
     * On phones the scene stays at 24.375rem (390px at 16px) so long names grow the solid floor
     * below without ever crossing over the court lines.
     */
    .club-hero-art {
      position: absolute;
      inset: 0 0 auto 0;
      width: 100%;
      height: 24.375rem;
    }

    .club-hero-body {
      position: relative;
      z-index: 2;
      margin-top: 17rem;
      pointer-events: none;
    }

    .club-hero-extras {
      pointer-events: auto;
    }

    @media (min-width: 700px) {
      .club-hero {
        min-height: 32.5rem;
        justify-content: flex-end;
      }

      .club-hero-art {
        height: 100%;
      }

      .club-hero-body {
        margin-top: 0;
        padding-top: 24.5rem;
      }

      .club-hero--split {
        min-height: 100dvh;
        padding-top: 71dvh;
      }

      .club-hero--split .club-hero-art {
        height: 100dvh;
      }

      .club-hero--split .club-hero-body {
        padding-top: 0;
      }
    }
  `,
  template: `
    <section
      [attr.aria-labelledby]="headingId"
      data-focus-surface="dark"
      class="club-hero"
      [class.club-hero--split]="splitMode()"
      [style.background]="floorGradient()"
    >
      <div class="club-hero-art">
        <app-court-scene
          [sport]="sport()"
          [animated]="true"
          [interactiveBall]="true"
          [clubSports]="sports()"
          (nextSportRequested)="sportSelected.emit($event)"
        />
      </div>

      <div class="club-hero-body">
        @if (headingLevel() === 1) {
          <h1 [id]="headingId" [class]="headingClass()">{{ name() }}</h1>
        } @else {
          <h2 [id]="headingId" [class]="headingClass()">{{ name() }}</h2>
        }

        @if (subtitle()) {
          <p class="mt-1.5 text-body leading-[1.375rem] font-[550] text-surface">
            {{ subtitle() }}
          </p>
        }

        <div class="club-hero-extras mt-2 empty:hidden">
          <ng-content />
        </div>
      </div>
    </section>
  `,
})
export class ClubHeroComponent {
  protected readonly headingId = `doblepared-club-hero-${++nextClubHeroId}`;

  readonly name = input.required<string>();
  readonly subtitle = input<string>('');
  readonly sport = input<Sport>('PADEL');
  readonly sports = input<readonly Sport[]>(SPORT_ORDER);
  readonly headingLevel = input<1 | 2>(1);
  readonly splitMode = input(false);

  readonly sportSelected = output<Sport>();

  protected readonly floorGradient = computed(() => FLOOR_GRADIENT[this.sport()]);
  protected readonly headingClass = computed(() =>
    this.name().length > 18 ? 'text-hero-long text-surface' : 'text-hero text-surface',
  );
}
