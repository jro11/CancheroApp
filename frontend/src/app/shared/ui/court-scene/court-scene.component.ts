import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  InjectionToken,
  input,
  NgZone,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { Sport } from '../../../api/models/sport';

export interface CourtSceneScheduler {
  now(): number;
  requestFrame(cb: (timestamp: number) => void): number;
  cancelFrame(id: number): void;
}

export const COURT_SCENE_SCHEDULER = new InjectionToken<CourtSceneScheduler>(
  'COURT_SCENE_SCHEDULER',
  {
    providedIn: 'root',
    factory: () => {
      const doc = inject(DOCUMENT);
      const view = doc.defaultView;
      return {
        now: () => view?.performance?.now() ?? Date.now(),
        requestFrame: (cb) =>
          view?.requestAnimationFrame
            ? view.requestAnimationFrame(cb)
            : (setTimeout(() => cb(Date.now()), 16) as unknown as number),
        cancelFrame: (id) => {
          if (view?.cancelAnimationFrame) {
            view.cancelAnimationFrame(id);
          } else {
            clearTimeout(id);
          }
        },
      };
    },
  },
);

export const SPORT_ORDER: readonly Sport[] = ['PADEL', 'FOOTBALL_5', 'TENNIS'];

const COURT_ART: Record<Sport, string> = {
  PADEL: '/art/court-padel.svg',
  FOOTBALL_5: '/art/court-football5.svg',
  TENNIS: '/art/court-tennis.svg',
};

const BALL_ART: Record<Sport, string> = {
  PADEL: '/art/ball.svg',
  FOOTBALL_5: '/art/ball-football5.svg',
  TENNIS: '/art/ball.svg',
};

const SHADOW_VAR: Record<Sport, string> = {
  PADEL: 'var(--color-court-strong)',
  FOOTBALL_5: 'var(--color-turf-strong)',
  TENNIS: 'var(--color-clay-strong)',
};

const ALL_PRELOAD_URLS: readonly string[] = [
  '/art/court-padel.svg',
  '/art/court-football5.svg',
  '/art/court-tennis.svg',
  '/art/ball.svg',
  '/art/ball-football5.svg',
];

const CROUCH_END = 80;
const PAN_DURATION = 470;
const JUMP_END = 560;
const BOUNCE1_END = 800;
const ANIMATION_END = 930;

let nextSceneId = 0;

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function easeInOutCubic(u: number): number {
  return u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
}

export function sportDirection(from: Sport, to: Sport): 1 | -1 {
  return SPORT_ORDER.indexOf(to) > SPORT_ORDER.indexOf(from) ? 1 : -1;
}

export function nextSportInClub(current: Sport, clubSports: readonly Sport[]): Sport | null {
  const ordered = SPORT_ORDER.filter((s) => clubSports.includes(s));
  if (ordered.length <= 1) {
    return null;
  }
  const idx = ordered.indexOf(current);
  if (idx < 0) {
    return ordered[0];
  }
  return ordered[(idx + 1) % ordered.length];
}

@Component({
  selector: 'app-court-scene',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: `
    :host {
      display: block;
      width: 100%;
      height: 100%;
    }

    .court-scene-svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .court-scene-hit {
      cursor: pointer;
    }

    .court-scene-ball {
      transform-box: fill-box;
      transform-origin: center;
    }
  `,
  template: `
    @if (animated()) {
      <svg
        #svgEl
        viewBox="0 0 800 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
        overflow="hidden"
        class="court-scene-svg"
      >
        <defs>
          <clipPath [id]="clipLeftId">
            <rect
              #clipLeftRect
              x="-2400"
              y="-800"
              width="2400"
              height="2400"
              transform="translate(1600 0)"
            />
          </clipPath>
          <clipPath [id]="clipRightId">
            <rect
              #clipRightRect
              x="0"
              y="-800"
              width="2400"
              height="2400"
              transform="translate(1600 0)"
            />
          </clipPath>
        </defs>

        <g #courtAWrap [attr.clip-path]="'url(#' + clipLeftId + ')'">
          <g #courtA>
            <image
              #courtAImg
              [attr.href]="initialCourtArt"
              x="0"
              y="0"
              width="800"
              height="800"
            />
          </g>
        </g>

        <g #courtBWrap [attr.clip-path]="'url(#' + clipRightId + ')'">
          <g #courtB>
            <image #courtBImg x="0" y="0" width="800" height="800" />
          </g>
        </g>

        <rect
          #dividerEl
          x="-5"
          y="-10"
          width="10"
          height="820"
          fill="var(--color-surface)"
          opacity="0"
        />

        <ellipse
          #shadowEl
          cx="554"
          cy="546"
          rx="40"
          ry="11"
          [attr.fill]="initialShadow"
          opacity="0.62"
        />

        <g #ballAWrap [attr.clip-path]="'url(#' + clipLeftId + ')'">
          <g
            #ballA
            [class.court-scene-hit]="interactiveBall()"
            (click)="onBallClick($event)"
          >
            <image
              #ballAImg
              [attr.href]="initialBallArt"
              x="512"
              y="458"
              width="68"
              height="68"
            />
          </g>
        </g>

        <g #ballBWrap [attr.clip-path]="'url(#' + clipRightId + ')'">
          <g
            #ballB
            [class.court-scene-hit]="interactiveBall()"
            (click)="onBallClick($event)"
          >
            <image #ballBImg x="512" y="458" width="68" height="68" />
          </g>
        </g>
      </svg>
    } @else {
      <svg
        viewBox="0 0 800 800"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        focusable="false"
        overflow="hidden"
        class="court-scene-svg"
      >
        <image [attr.href]="staticCourtArt()" x="0" y="0" width="800" height="800" />
        <g [attr.transform]="staticBallGroupTransform()">
          <ellipse
            cx="556"
            cy="546"
            rx="40"
            ry="11"
            [attr.fill]="staticShadow()"
            opacity="0.6"
          />
          <g class="court-scene-ball">
            <image [attr.href]="staticBallArt()" x="512" y="458" width="68" height="68" />
          </g>
        </g>
      </svg>
    }
  `,
})
export class CourtSceneComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngZone = inject(NgZone);
  private readonly scheduler = inject(COURT_SCENE_SCHEDULER);

  private readonly uid = ++nextSceneId;
  protected readonly clipLeftId = `canchero-scene-${this.uid}-left`;
  protected readonly clipRightId = `canchero-scene-${this.uid}-right`;

  readonly sport = input.required<Sport>();
  readonly animated = input(false);
  readonly interactiveBall = input(false);
  readonly clubSports = input<readonly Sport[]>(SPORT_ORDER);
  readonly panesCount = input(1);

  readonly nextSportRequested = output<Sport>();

  private readonly svgEl = viewChild<ElementRef<SVGSVGElement>>('svgEl');
  private readonly clipLeftRect = viewChild<ElementRef<SVGRectElement>>('clipLeftRect');
  private readonly clipRightRect = viewChild<ElementRef<SVGRectElement>>('clipRightRect');
  private readonly courtAWrap = viewChild<ElementRef<SVGGElement>>('courtAWrap');
  private readonly courtBWrap = viewChild<ElementRef<SVGGElement>>('courtBWrap');
  private readonly courtA = viewChild<ElementRef<SVGGElement>>('courtA');
  private readonly courtB = viewChild<ElementRef<SVGGElement>>('courtB');
  private readonly courtAImg = viewChild<ElementRef<SVGImageElement>>('courtAImg');
  private readonly courtBImg = viewChild<ElementRef<SVGImageElement>>('courtBImg');
  private readonly dividerEl = viewChild<ElementRef<SVGRectElement>>('dividerEl');
  private readonly shadowEl = viewChild<ElementRef<SVGEllipseElement>>('shadowEl');
  private readonly ballAWrap = viewChild<ElementRef<SVGGElement>>('ballAWrap');
  private readonly ballBWrap = viewChild<ElementRef<SVGGElement>>('ballBWrap');
  private readonly ballA = viewChild<ElementRef<SVGGElement>>('ballA');
  private readonly ballB = viewChild<ElementRef<SVGGElement>>('ballB');
  private readonly ballAImg = viewChild<ElementRef<SVGImageElement>>('ballAImg');
  private readonly ballBImg = viewChild<ElementRef<SVGImageElement>>('ballBImg');

  protected readonly initialCourtArt = COURT_ART.PADEL;
  protected readonly initialBallArt = BALL_ART.PADEL;
  protected readonly initialShadow = SHADOW_VAR.PADEL;

  protected readonly staticCourtArt = computed(() => COURT_ART[this.sport()]);
  protected readonly staticBallArt = computed(() => BALL_ART[this.sport()]);
  protected readonly staticShadow = computed(() => SHADOW_VAR[this.sport()]);
  protected readonly staticBallGroupTransform = computed(() => {
    const count = this.panesCount();
    if (count >= 3) {
      return 'translate(-110 0)';
    }
    if (count === 2) {
      return 'translate(-62 0)';
    }
    return '';
  });

  private currentSport: Sport = 'PADEL';
  private viewReady = false;
  private rafId: number | null = null;
  private reducedMotion = false;
  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    this.setupReducedMotionListener();

    afterNextRender(() => {
      this.viewReady = true;
      if (this.animated()) {
        this.currentSport = this.sport();
        this.snapTo(this.currentSport);
        this.preloadArt();
      }
    });

    effect(() => {
      const next = this.sport();
      const isAnimated = this.animated();
      if (!isAnimated) {
        this.currentSport = next;
        return;
      }

      untracked(() => {
        if (!this.viewReady) {
          this.currentSport = next;
          return;
        }
        if (next === this.currentSport) {
          return;
        }
        this.transitionTo(next);
      });
    });

    this.destroyRef.onDestroy(() => {
      this.cancelActiveAnimation();
      if (this.mediaQuery) {
        this.mediaQuery.removeEventListener('change', this.onReducedMotionChange);
        this.mediaQuery = null;
      }
    });
  }

  protected onBallClick(event: MouseEvent): void {
    if (!this.interactiveBall()) {
      return;
    }
    event.stopPropagation();
    const next = nextSportInClub(this.currentSport, this.clubSports());
    if (next && next !== this.currentSport) {
      this.nextSportRequested.emit(next);
      return;
    }
    this.bounceInPlace();
  }

  bounceInPlace(): void {
    if (!this.animated() || !this.viewReady) {
      return;
    }
    this.cancelActiveAnimation();
    this.snapTo(this.currentSport);
    if (this.isReducedMotion()) {
      return;
    }

    const sport = this.currentSport;
    this.ngZone.runOutsideAngular(() => {
      const t0 = this.scheduler.now();
      const step = (now: number) => {
        const t = Math.max(0, now - t0);
        const { h, sq } = this.computeBallVertical(t);
        const q = clamp01((t - CROUCH_END) / (ANIMATION_END - CROUCH_END));
        const rot = 360 * (1 - Math.pow(1 - q, 2));
        this.applyBallAndShadow(0, h, rot, sq, SHADOW_VAR[sport]);

        if (t < ANIMATION_END) {
          this.rafId = this.scheduler.requestFrame(step);
        } else {
          this.rafId = null;
          this.snapTo(sport);
        }
      };
      this.rafId = this.scheduler.requestFrame(step);
    });
  }

  private transitionTo(target: Sport): void {
    this.cancelActiveAnimation();
    const from = this.currentSport;
    const dir = sportDirection(from, target);
    this.currentSport = target;

    if (this.isReducedMotion()) {
      this.snapTo(target);
      return;
    }

    // Prepare both layers before starting the frame loop
    this.setImageHref(this.courtAImg()?.nativeElement, COURT_ART[from]);
    this.setImageHref(this.ballAImg()?.nativeElement, BALL_ART[from]);
    this.setImageHref(this.courtBImg()?.nativeElement, COURT_ART[target]);
    this.setImageHref(this.ballBImg()?.nativeElement, BALL_ART[target]);

    const leftUrl = `url(#${this.clipLeftId})`;
    const rightUrl = `url(#${this.clipRightId})`;
    if (dir > 0) {
      this.courtAWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
      this.ballAWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
      this.courtBWrap()?.nativeElement.setAttribute('clip-path', rightUrl);
      this.ballBWrap()?.nativeElement.setAttribute('clip-path', rightUrl);
    } else {
      this.courtAWrap()?.nativeElement.setAttribute('clip-path', rightUrl);
      this.ballAWrap()?.nativeElement.setAttribute('clip-path', rightUrl);
      this.courtBWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
      this.ballBWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
    }

    const visibleWidth = this.measureVisibleWidth();
    const visibleLeft = 400 - visibleWidth / 2;
    const maxDx =
      dir > 0
        ? Math.max(0, Math.min(95, visibleLeft + visibleWidth - 590))
        : Math.max(0, Math.min(150, 546 - (visibleLeft + 44)));

    this.ngZone.runOutsideAngular(() => {
      const t0 = this.scheduler.now();

      const step = (now: number) => {
        const t = Math.max(0, now - t0);
        const p = easeInOutCubic(clamp01((t - CROUCH_END) / PAN_DURATION));

        this.courtA()?.nativeElement.setAttribute('transform', `translate(${-dir * p * visibleWidth} 0)`);
        this.courtB()?.nativeElement.setAttribute(
          'transform',
          `translate(${dir * (1 - p) * visibleWidth} 0)`,
        );

        const edge = dir > 0 ? visibleLeft + visibleWidth * (1 - p) : visibleLeft + visibleWidth * p;
        const clipTranslate = `translate(${edge} 0)`;
        this.clipLeftRect()?.nativeElement.setAttribute('transform', clipTranslate);
        this.clipRightRect()?.nativeElement.setAttribute('transform', clipTranslate);

        const divider = this.dividerEl()?.nativeElement;
        if (divider) {
          divider.setAttribute('transform', clipTranslate);
          divider.setAttribute('opacity', p > 0 && p < 1 ? '1' : '0');
        }

        const { h, sq } = this.computeBallVertical(t);
        const q = clamp01((t - CROUCH_END) / (ANIMATION_END - CROUCH_END));
        const swayPhase = clamp01((t - CROUCH_END) / (BOUNCE1_END - CROUCH_END));
        const dx = dir * maxDx * Math.sin(Math.PI * swayPhase) * (1 - q * 0.4);
        const rot = dir * 720 * (1 - Math.pow(1 - q, 2));
        const shadowFill = p < 0.5 ? SHADOW_VAR[from] : SHADOW_VAR[target];

        this.applyBallAndShadow(dx, h, rot, sq, shadowFill);

        if (t < ANIMATION_END) {
          this.rafId = this.scheduler.requestFrame(step);
        } else {
          this.rafId = null;
          this.snapTo(target);
        }
      };

      this.rafId = this.scheduler.requestFrame(step);
    });
  }

  private snapTo(sport: Sport): void {
    this.setImageHref(this.courtAImg()?.nativeElement, COURT_ART[sport]);
    this.setImageHref(this.ballAImg()?.nativeElement, BALL_ART[sport]);
    this.setImageHref(this.courtBImg()?.nativeElement, '');
    this.setImageHref(this.ballBImg()?.nativeElement, '');

    const leftUrl = `url(#${this.clipLeftId})`;
    const rightUrl = `url(#${this.clipRightId})`;
    this.courtAWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
    this.ballAWrap()?.nativeElement.setAttribute('clip-path', leftUrl);
    this.courtBWrap()?.nativeElement.setAttribute('clip-path', rightUrl);
    this.ballBWrap()?.nativeElement.setAttribute('clip-path', rightUrl);

    this.clipLeftRect()?.nativeElement.setAttribute('transform', 'translate(1600 0)');
    this.clipRightRect()?.nativeElement.setAttribute('transform', 'translate(1600 0)');

    this.courtA()?.nativeElement.setAttribute('transform', '');
    this.courtB()?.nativeElement.setAttribute('transform', '');

    const divider = this.dividerEl()?.nativeElement;
    if (divider) {
      divider.setAttribute('opacity', '0');
      divider.setAttribute('transform', '');
    }

    this.applyBallAndShadow(0, 0, 0, 1, SHADOW_VAR[sport]);
  }

  private computeBallVertical(t: number): { h: number; sq: number } {
    if (t < CROUCH_END) {
      return {
        h: 0,
        sq: 1 - 0.28 * Math.sin(((Math.PI / 2) * t) / CROUCH_END),
      };
    }
    if (t < JUMP_END) {
      const u = (t - CROUCH_END) / (JUMP_END - CROUCH_END);
      return {
        h: 4 * 330 * u * (1 - u),
        sq: 1 + 0.12 * Math.max(0, 1 - u * 6),
      };
    }
    if (t < BOUNCE1_END) {
      const u = (t - JUMP_END) / (BOUNCE1_END - JUMP_END);
      return {
        h: 4 * 105 * u * (1 - u),
        sq: 1 - 0.24 * Math.max(0, 1 - u * 7),
      };
    }
    if (t < ANIMATION_END) {
      const u = (t - BOUNCE1_END) / (ANIMATION_END - BOUNCE1_END);
      return {
        h: 4 * 26 * u * (1 - u),
        sq: 1 - 0.1 * Math.max(0, 1 - u * 6),
      };
    }
    return { h: 0, sq: 1 };
  }

  private applyBallAndShadow(
    dx: number,
    h: number,
    rot: number,
    sq: number,
    shadowFill: string,
  ): void {
    const w = 1 + (1 - sq) * 0.7;
    const y = 492 - h + (1 - sq) * 33;
    const ballTransform = `translate(${546 + dx} ${y}) scale(${w} ${sq}) rotate(${rot}) translate(-546 -492)`;
    this.ballA()?.nativeElement.setAttribute('transform', ballTransform);
    this.ballB()?.nativeElement.setAttribute('transform', ballTransform);

    const f = Math.max(0.35, 1 - h / 480);
    const shadow = this.shadowEl()?.nativeElement;
    if (shadow) {
      shadow.setAttribute(
        'transform',
        `translate(${554 + dx} 546) scale(${f} ${f}) translate(-554 -546)`,
      );
      shadow.setAttribute('opacity', String(0.62 * f));
      shadow.setAttribute('fill', shadowFill);
    }
  }

  private measureVisibleWidth(): number {
    const svg = this.svgEl()?.nativeElement;
    if (!svg) {
      return 800;
    }
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      return 800;
    }
    return Math.min(800, (800 * rect.width) / Math.max(rect.width, rect.height));
  }

  private setImageHref(el: SVGImageElement | undefined, href: string): void {
    if (!el) {
      return;
    }
    if (href) {
      el.setAttribute('href', href);
    } else {
      el.removeAttribute('href');
    }
  }

  private cancelActiveAnimation(): void {
    if (this.rafId !== null) {
      this.scheduler.cancelFrame(this.rafId);
      this.rafId = null;
    }
  }

  private isReducedMotion(): boolean {
    if (this.mediaQuery) {
      return this.mediaQuery.matches;
    }
    return this.reducedMotion;
  }

  private setupReducedMotionListener(): void {
    const view = this.document.defaultView;
    if (!view || typeof view.matchMedia !== 'function') {
      return;
    }
    const mql = view.matchMedia('(prefers-reduced-motion: reduce)');
    this.mediaQuery = mql;
    this.reducedMotion = mql.matches;
    mql.addEventListener('change', this.onReducedMotionChange);
  }

  private readonly onReducedMotionChange = (event: MediaQueryListEvent): void => {
    this.reducedMotion = event.matches;
    if (event.matches && this.rafId !== null) {
      this.cancelActiveAnimation();
      this.snapTo(this.currentSport);
    }
  };

  private preloadArt(): void {
    const view = this.document.defaultView;
    if (!view || typeof view.Image !== 'function') {
      return;
    }
    for (const url of ALL_PRELOAD_URLS) {
      const img = new view.Image();
      img.src = url;
    }
  }
}
