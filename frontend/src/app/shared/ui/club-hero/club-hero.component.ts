import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import { Sport } from '../../../api/models/sport';

const COURT_ART: Record<Sport, string> = {
  PADEL: '/art/court-padel.svg',
  FOOTBALL_5: '/art/court-football5.svg',
  TENNIS: '/art/court-tennis.svg',
};

const FLOOR_GRADIENT: Record<Sport, string> = {
  PADEL: 'linear-gradient(90deg, var(--color-art-floor) 50%, var(--color-art-floor-light) 50%)',
  FOOTBALL_5:
    'linear-gradient(90deg, var(--color-art-turf-floor) 50%, var(--color-art-turf-floor-light) 50%)',
  TENNIS:
    'linear-gradient(90deg, var(--color-art-clay-floor) 50%, var(--color-art-clay-floor-light) 50%)',
};

const SPORT_ORDER: Record<Sport, number> = {
  PADEL: 0,
  FOOTBALL_5: 1,
  TENNIS: 2,
};

let nextClubHeroId = 0;

@Component({
  selector: 'app-club-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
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
     * At 50% 70% the near line (y=560 / 800 = 70%) always falls at 70% of the picture's height.
     * On phones the picture stays at 24.375rem (390px at 16px) so long names grow the solid floor
     * below without ever crossing over the court lines.
     */
    .club-hero-art {
      position: absolute;
      inset: 0 0 auto 0;
      width: 100%;
      height: 24.375rem;
      pointer-events: none;
    }

    .club-hero-img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
      object-position: 50% 70%;
    }

    .club-hero-body {
      position: relative;
      z-index: 2;
      margin-top: 17rem;
    }

    .club-hero-wipe-layer {
      position: absolute;
      inset: 0;
      z-index: 1;
      pointer-events: none;
    }

    .club-hero-wipe-right .club-hero-wipe-img {
      animation: club-hero-reveal-from-right var(--motion-sport) var(--motion-ease) forwards;
    }

    .club-hero-wipe-right .club-hero-wipe-line {
      animation: club-hero-line-from-right var(--motion-sport) var(--motion-ease) forwards;
    }

    .club-hero-wipe-left .club-hero-wipe-img {
      animation: club-hero-reveal-from-left var(--motion-sport) var(--motion-ease) forwards;
    }

    .club-hero-wipe-left .club-hero-wipe-line {
      animation: club-hero-line-from-left var(--motion-sport) var(--motion-ease) forwards;
    }

    .club-hero-wipe-line {
      position: absolute;
      top: 0;
      bottom: 0;
      width: 0.375rem;
      background-color: var(--color-surface);
      pointer-events: none;
    }

    @keyframes club-hero-reveal-from-right {
      from {
        clip-path: inset(0 0 0 100%);
      }
      to {
        clip-path: inset(0 0 0 0%);
      }
    }

    @keyframes club-hero-line-from-right {
      from {
        left: 100%;
      }
      to {
        left: -0.375rem;
      }
    }

    @keyframes club-hero-reveal-from-left {
      from {
        clip-path: inset(0 100% 0 0);
      }
      to {
        clip-path: inset(0 0% 0 0);
      }
    }

    @keyframes club-hero-line-from-left {
      from {
        left: 0%;
      }
      to {
        left: 100%;
      }
    }

    @media (min-width: 700px) {
      .club-hero--split {
        min-height: 100dvh;
        justify-content: flex-end;
        padding-top: 71dvh;
      }

      .club-hero--split .club-hero-art {
        height: 100dvh;
      }

      .club-hero--split .club-hero-body {
        margin-top: 0;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .club-hero-wipe-img,
      .club-hero-wipe-line {
        animation: none !important;
        clip-path: none !important;
      }

      .club-hero-wipe-line {
        display: none;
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
      <div class="club-hero-art" aria-hidden="true">
        <img
          [src]="baseArt()"
          alt=""
          class="club-hero-img"
          decoding="async"
        />

        @if (incomingSport(); as nextSport) {
          @for (token of [transitionToken()]; track token) {
            <div
              class="club-hero-wipe-layer"
              [class.club-hero-wipe-right]="wipeDirection() === 'right'"
              [class.club-hero-wipe-left]="wipeDirection() === 'left'"
              (animationend)="finishTransition()"
            >
              <img
                [src]="artFor(nextSport)"
                alt=""
                class="club-hero-img club-hero-wipe-img"
                decoding="async"
              />
              <span class="club-hero-wipe-line"></span>
            </div>
          }
        }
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

        <div class="mt-2 empty:hidden">
          <ng-content />
        </div>
      </div>
    </section>
  `,
})
export class ClubHeroComponent {
  private readonly document = inject(DOCUMENT);

  protected readonly headingId = `canchero-club-hero-${++nextClubHeroId}`;

  readonly name = input.required<string>();
  readonly subtitle = input<string>('');
  readonly sport = input<Sport>('PADEL');
  readonly headingLevel = input<1 | 2>(1);
  readonly splitMode = input(false);

  protected readonly settledSport = signal<Sport>('PADEL');
  protected readonly incomingSport = signal<Sport | null>(null);
  protected readonly wipeDirection = signal<'right' | 'left'>('right');
  protected readonly transitionToken = signal(0);

  private initialized = false;

  protected readonly baseArt = computed(() => COURT_ART[this.settledSport()]);
  protected readonly floorGradient = computed(() => FLOOR_GRADIENT[this.sport()]);
  protected readonly headingClass = computed(() =>
    this.name().length > 18 ? 'text-hero-long text-surface' : 'text-hero text-surface',
  );

  constructor() {
    effect(() => {
      const next = this.sport();
      const prev = untracked(() => this.settledSport());

      if (!this.initialized) {
        this.initialized = true;
        this.settledSport.set(next);
        this.incomingSport.set(null);
        return;
      }

      if (next === prev && untracked(() => this.incomingSport()) === null) {
        return;
      }

      const activeFrom = untracked(() => this.incomingSport()) ?? prev;
      if (activeFrom === next) {
        return;
      }

      if (this.prefersReducedMotion()) {
        this.settledSport.set(next);
        this.incomingSport.set(null);
        return;
      }

      this.settledSport.set(activeFrom);
      this.wipeDirection.set(SPORT_ORDER[next] >= SPORT_ORDER[activeFrom] ? 'right' : 'left');
      this.incomingSport.set(next);
      this.transitionToken.update((n) => n + 1);
    });
  }

  protected artFor(sport: Sport): string {
    return COURT_ART[sport];
  }

  protected finishTransition(): void {
    const target = this.incomingSport();
    if (target) {
      this.settledSport.set(target);
      this.incomingSport.set(null);
    }
  }

  private prefersReducedMotion(): boolean {
    const view = this.document.defaultView;
    if (!view || typeof view.matchMedia !== 'function') {
      return false;
    }
    return view.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }
}
