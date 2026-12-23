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
  viewChildren,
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

type BallKind = 'yellow' | 'football';

const COURT_ART: Record<Sport, string> = {
  PADEL: '/art/court-padel.svg',
  FOOTBALL_5: '/art/court-football5.svg',
  TENNIS: '/art/court-tennis.svg',
};

const BALL_KIND: Record<Sport, BallKind> = {
  PADEL: 'yellow',
  FOOTBALL_5: 'football',
  TENNIS: 'yellow',
};

const BALL_ART_BY_KIND: Record<BallKind, string> = {
  yellow: '/art/ball.svg',
  football: '/art/ball-football5.svg',
};

const BALL_KIND_ORDER: readonly BallKind[] = ['yellow', 'football'];

const SHADOW_VAR: Record<Sport, string> = {
  PADEL: 'var(--color-court-strong)',
  FOOTBALL_5: 'var(--color-turf-strong)',
  TENNIS: 'var(--color-clay-strong)',
};

const HIDDEN_TRANSFORM = 'translate(1600 0)';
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
          <clipPath [id]="clipFullId">
            <rect x="-800" y="-800" width="2400" height="2400" />
          </clipPath>
          <clipPath [id]="clipHiddenId">
            <rect x="1600" y="-800" width="800" height="2400" />
          </clipPath>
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

        @for (s of renderedSports(); track s) {
          <g
            #courtWrap
            [attr.data-court-sport]="s"
            [attr.clip-path]="initialCourtClipPath(s)"
          >
            <g
              #courtLayer
              [attr.data-court-layer]="s"
              [attr.transform]="initialCourtTransform(s)"
            >
              <image [attr.href]="courtArt(s)" x="0" y="0" width="800" height="800" />
            </g>
          </g>
        }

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
          [attr.fill]="initialShadowFill()"
          opacity="0.62"
        />

        @for (kind of renderedBallKinds(); track kind) {
          <g
            #ballWrap
            [attr.data-ball-kind]="kind"
            [attr.clip-path]="initialBallClipPath(kind)"
          >
            <g
              #ballLayer
              [attr.data-ball-layer]="kind"
              [attr.transform]="initialBallTransform(kind)"
              [class.court-scene-hit]="interactiveBall()"
              (click)="onBallClick($event)"
            >
              <image [attr.href]="ballArtForKind(kind)" x="512" y="458" width="68" height="68" />
            </g>
          </g>
        }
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
  protected readonly clipFullId = `doblepared-scene-${this.uid}-full`;
  protected readonly clipHiddenId = `doblepared-scene-${this.uid}-hidden`;
  protected readonly clipLeftId = `doblepared-scene-${this.uid}-left`;
  protected readonly clipRightId = `doblepared-scene-${this.uid}-right`;

  readonly sport = input.required<Sport>();
  readonly animated = input(false);
  readonly interactiveBall = input(false);
  readonly clubSports = input<readonly Sport[]>(SPORT_ORDER);
  readonly panesCount = input(1);

  readonly nextSportRequested = output<Sport>();

  private readonly svgEl = viewChild<ElementRef<SVGSVGElement>>('svgEl');
  private readonly clipLeftRect = viewChild<ElementRef<SVGRectElement>>('clipLeftRect');
  private readonly clipRightRect = viewChild<ElementRef<SVGRectElement>>('clipRightRect');
  private readonly courtWraps = viewChildren<ElementRef<SVGGElement>>('courtWrap');
  private readonly courtLayers = viewChildren<ElementRef<SVGGElement>>('courtLayer');
  private readonly dividerEl = viewChild<ElementRef<SVGRectElement>>('dividerEl');
  private readonly shadowEl = viewChild<ElementRef<SVGEllipseElement>>('shadowEl');
  private readonly ballWraps = viewChildren<ElementRef<SVGGElement>>('ballWrap');
  private readonly ballLayers = viewChildren<ElementRef<SVGGElement>>('ballLayer');

  protected readonly renderedSports = computed<readonly Sport[]>(() => {
    const club = this.clubSports();
    const active = this.sport();
    const ordered = SPORT_ORDER.filter((s) => club.includes(s) || s === active);
    return ordered.length > 0 ? ordered : [active];
  });

  protected readonly renderedBallKinds = computed<readonly BallKind[]>(() => {
    const needed = new Set<BallKind>(this.renderedSports().map((s) => BALL_KIND[s]));
    return BALL_KIND_ORDER.filter((kind) => needed.has(kind));
  });

  protected readonly staticCourtArt = computed(() => COURT_ART[this.sport()]);
  protected readonly staticBallArt = computed(() => BALL_ART_BY_KIND[BALL_KIND[this.sport()]]);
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

  private initialSportValue: Sport | null = null;
  private currentSport: Sport | null = null;
  private viewReady = false;
  private rafId: number | null = null;
  private reducedMotion = false;
  private mediaQuery: MediaQueryList | null = null;

  constructor() {
    this.setupReducedMotionListener();

    afterNextRender(() => {
      this.viewReady = true;
      if (this.animated()) {
        const active = this.sport();
        this.currentSport = active;
        this.snapTo(active);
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
        if (this.currentSport === null) {
          this.currentSport = next;
          this.snapTo(next);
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

  protected courtArt(sport: Sport): string {
    return COURT_ART[sport];
  }

  protected ballArtForKind(kind: BallKind): string {
    return BALL_ART_BY_KIND[kind];
  }

  protected initialCourtClipPath(sport: Sport): string {
    return sport === this.getInitialSport()
      ? `url(#${this.clipFullId})`
      : `url(#${this.clipHiddenId})`;
  }

  protected initialCourtTransform(sport: Sport): string {
    return sport === this.getInitialSport() ? '' : HIDDEN_TRANSFORM;
  }

  protected initialBallClipPath(kind: BallKind): string {
    return kind === BALL_KIND[this.getInitialSport()]
      ? `url(#${this.clipFullId})`
      : `url(#${this.clipHiddenId})`;
  }

  protected initialBallTransform(kind: BallKind): string {
    return kind === BALL_KIND[this.getInitialSport()] ? '' : HIDDEN_TRANSFORM;
  }

  protected initialShadowFill(): string {
    return SHADOW_VAR[this.getInitialSport()];
  }

  protected onBallClick(event: MouseEvent): void {
    if (!this.interactiveBall()) {
      return;
    }
    event.stopPropagation();
    const active = this.currentSport ?? this.sport();
    const next = nextSportInClub(active, this.clubSports());
    if (next && next !== active) {
      this.nextSportRequested.emit(next);
      return;
    }
    this.bounceInPlace();
  }

  bounceInPlace(): void {
    if (!this.animated() || !this.viewReady) {
      return;
    }
    const sport = this.currentSport ?? this.sport();
    this.cancelActiveAnimation();
    this.snapTo(sport);
    if (this.isReducedMotion()) {
      return;
    }

    const activeBall = this.ballLayerFor(BALL_KIND[sport]);
    this.ngZone.runOutsideAngular(() => {
      const t0 = this.scheduler.now();
      const step = (now: number) => {
        const t = Math.max(0, now - t0);
        const { h, sq } = this.computeBallVertical(t);
        const q = clamp01((t - CROUCH_END) / (ANIMATION_END - CROUCH_END));
        const rot = 360 * (1 - Math.pow(1 - q, 2));
        this.applyBallAndShadow(
          activeBall ? [activeBall] : [],
          0,
          h,
          rot,
          sq,
          SHADOW_VAR[sport],
        );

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
    const from = this.currentSport ?? target;
    const dir = sportDirection(from, target);
    this.currentSport = target;

    if (this.isReducedMotion()) {
      this.snapTo(target);
      return;
    }

    const fullUrl = `url(#${this.clipFullId})`;
    const hiddenUrl = `url(#${this.clipHiddenId})`;
    const leftUrl = `url(#${this.clipLeftId})`;
    const rightUrl = `url(#${this.clipRightId})`;

    // Configure court clip-paths once; hide any third court outside the viewport
    for (const ref of this.courtWraps()) {
      const el = ref.nativeElement;
      const sport = el.getAttribute('data-court-sport') as Sport | null;
      if (sport === from) {
        el.setAttribute('clip-path', dir > 0 ? leftUrl : rightUrl);
      } else if (sport === target) {
        el.setAttribute('clip-path', dir > 0 ? rightUrl : leftUrl);
      } else {
        el.setAttribute('clip-path', hiddenUrl);
      }
    }
    for (const ref of this.courtLayers()) {
      const el = ref.nativeElement;
      const sport = el.getAttribute('data-court-layer') as Sport | null;
      if (sport !== from && sport !== target) {
        el.setAttribute('transform', HIDDEN_TRANSFORM);
      }
    }

    // Configure ball clip-paths once; reuse the single yellow ball when Padel <-> Tennis
    const fromKind = BALL_KIND[from];
    const targetKind = BALL_KIND[target];
    const activeBallLayers: SVGGElement[] = [];

    for (const ref of this.ballWraps()) {
      const el = ref.nativeElement;
      const kind = el.getAttribute('data-ball-kind') as BallKind | null;
      if (fromKind === targetKind) {
        el.setAttribute('clip-path', kind === targetKind ? fullUrl : hiddenUrl);
      } else if (kind === fromKind) {
        el.setAttribute('clip-path', dir > 0 ? leftUrl : rightUrl);
      } else if (kind === targetKind) {
        el.setAttribute('clip-path', dir > 0 ? rightUrl : leftUrl);
      } else {
        el.setAttribute('clip-path', hiddenUrl);
      }
    }
    for (const ref of this.ballLayers()) {
      const el = ref.nativeElement;
      const kind = el.getAttribute('data-ball-layer') as BallKind | null;
      if (kind === fromKind || kind === targetKind) {
        activeBallLayers.push(el);
      } else {
        el.setAttribute('transform', HIDDEN_TRANSFORM);
      }
    }

    const fromCourtLayer = this.courtLayerFor(from);
    const targetCourtLayer = this.courtLayerFor(target);
    const visibleWidth = this.measureVisibleWidth();
    const visibleLeft = 400 - visibleWidth / 2;
    const maxDx =
      dir > 0
        ? Math.max(0, Math.min(95, visibleLeft + visibleWidth - 590))
        : Math.max(0, Math.min(150, 546 - (visibleLeft + 44)));

    const renderAt = (t: number) => {
      const p = easeInOutCubic(clamp01((t - CROUCH_END) / PAN_DURATION));

      fromCourtLayer?.setAttribute('transform', `translate(${-dir * p * visibleWidth} 0)`);
      targetCourtLayer?.setAttribute(
        'transform',
        `translate(${dir * (1 - p) * visibleWidth} 0)`,
      );

      const edge =
        dir > 0 ? visibleLeft + visibleWidth * (1 - p) : visibleLeft + visibleWidth * p;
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

      this.applyBallAndShadow(activeBallLayers, dx, h, rot, sq, shadowFill);
    };

    renderAt(0);

    this.ngZone.runOutsideAngular(() => {
      const t0 = this.scheduler.now();

      const step = (now: number) => {
        const t = Math.max(0, now - t0);
        renderAt(t);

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
    const fullUrl = `url(#${this.clipFullId})`;
    const hiddenUrl = `url(#${this.clipHiddenId})`;
    const activeKind = BALL_KIND[sport];

    for (const ref of this.courtWraps()) {
      const el = ref.nativeElement;
      const isTarget = el.getAttribute('data-court-sport') === sport;
      el.setAttribute('clip-path', isTarget ? fullUrl : hiddenUrl);
    }
    for (const ref of this.courtLayers()) {
      const el = ref.nativeElement;
      const isTarget = el.getAttribute('data-court-layer') === sport;
      el.setAttribute('transform', isTarget ? '' : HIDDEN_TRANSFORM);
    }

    const activeBallLayers: SVGGElement[] = [];
    for (const ref of this.ballWraps()) {
      const el = ref.nativeElement;
      const isTarget = el.getAttribute('data-ball-kind') === activeKind;
      el.setAttribute('clip-path', isTarget ? fullUrl : hiddenUrl);
    }
    for (const ref of this.ballLayers()) {
      const el = ref.nativeElement;
      const isTarget = el.getAttribute('data-ball-layer') === activeKind;
      if (isTarget) {
        activeBallLayers.push(el);
      } else {
        el.setAttribute('transform', HIDDEN_TRANSFORM);
      }
    }

    const divider = this.dividerEl()?.nativeElement;
    if (divider) {
      divider.setAttribute('opacity', '0');
      divider.setAttribute('transform', '');
    }

    this.applyBallAndShadow(activeBallLayers, 0, 0, 0, 1, SHADOW_VAR[sport]);
  }

  private getInitialSport(): Sport {
    if (this.initialSportValue === null) {
      this.initialSportValue = untracked(() => this.sport());
    }
    return this.initialSportValue;
  }

  private courtLayerFor(sport: Sport): SVGGElement | undefined {
    return this.courtLayers().find(
      (ref) => ref.nativeElement.getAttribute('data-court-layer') === sport,
    )?.nativeElement;
  }

  private ballLayerFor(kind: BallKind): SVGGElement | undefined {
    return this.ballLayers().find(
      (ref) => ref.nativeElement.getAttribute('data-ball-layer') === kind,
    )?.nativeElement;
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
    balls: readonly SVGGElement[],
    dx: number,
    h: number,
    rot: number,
    sq: number,
    shadowFill: string,
  ): void {
    const w = 1 + (1 - sq) * 0.7;
    const y = 492 - h + (1 - sq) * 33;
    const ballTransform =
      dx === 0 && h === 0 && rot === 0 && sq === 1
        ? ''
        : `translate(${546 + dx} ${y}) scale(${w} ${sq}) rotate(${rot}) translate(-546 -492)`;
    for (const ball of balls) {
      ball.setAttribute('transform', ballTransform);
    }

    const f = Math.max(0.35, 1 - h / 480);
    const shadow = this.shadowEl()?.nativeElement;
    if (shadow) {
      const shadowTransform =
        dx === 0 && h === 0
          ? ''
          : `translate(${554 + dx} 546) scale(${f} ${f}) translate(-554 -546)`;
      shadow.setAttribute('transform', shadowTransform);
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
      this.snapTo(this.currentSport ?? this.sport());
    }
  };
}
