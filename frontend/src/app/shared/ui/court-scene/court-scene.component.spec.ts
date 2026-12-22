import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Sport } from '../../../api/models/sport';
import {
  COURT_SCENE_SCHEDULER,
  CourtSceneComponent,
  CourtSceneScheduler,
} from './court-scene.component';

class FakeFrameClock implements CourtSceneScheduler {
  private currentTime = 0;
  private nextId = 1;
  readonly pending = new Map<number, (ts: number) => void>();
  cancelledCount = 0;

  now(): number {
    return this.currentTime;
  }

  requestFrame(cb: (timestamp: number) => void): number {
    const id = this.nextId++;
    this.pending.set(id, cb);
    return id;
  }

  cancelFrame(id: number): void {
    if (this.pending.delete(id)) {
      this.cancelledCount++;
    }
  }

  advance(ms: number): void {
    this.currentTime += ms;
    const entries = Array.from(this.pending.entries());
    this.pending.clear();
    for (const [, cb] of entries) {
      cb(this.currentTime);
    }
  }
}

interface MockMediaQueryList {
  matches: boolean;
  addEventListener: (type: string, listener: (e: MediaQueryListEvent) => void) => void;
  removeEventListener: (type: string, listener: (e: MediaQueryListEvent) => void) => void;
  setMatches: (value: boolean) => void;
}

function createMockMatchMedia(initialReduced = false): MockMediaQueryList {
  const listeners = new Set<(e: MediaQueryListEvent) => void>();
  const mql: MockMediaQueryList = {
    matches: initialReduced,
    addEventListener: (_type, listener) => listeners.add(listener),
    removeEventListener: (_type, listener) => listeners.delete(listener),
    setMatches: (value: boolean) => {
      mql.matches = value;
      for (const listener of listeners) {
        listener({ matches: value } as MediaQueryListEvent);
      }
    },
  };
  return mql;
}

@Component({
  imports: [CourtSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-court-scene
      [sport]="sport()"
      [animated]="true"
      [interactiveBall]="true"
      [clubSports]="clubSports()"
      (nextSportRequested)="requested.push($event)"
    />
  `,
})
class AnimatedSceneHostComponent {
  readonly sport = signal<Sport>('PADEL');
  readonly clubSports = signal<readonly Sport[]>(['PADEL', 'FOOTBALL_5', 'TENNIS']);
  readonly requested: Sport[] = [];
}

@Component({
  imports: [CourtSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-court-scene
      sport="FOOTBALL_5"
      [animated]="true"
      [clubSports]="['PADEL', 'FOOTBALL_5', 'TENNIS']"
    />
  `,
})
class FootballInitialHostComponent {}

@Component({
  imports: [CourtSceneComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-court-scene sport="PADEL" [animated]="true" />
    <app-court-scene sport="FOOTBALL_5" [animated]="true" />
    <app-court-scene sport="TENNIS" [animated]="true" />
  `,
})
class MultiSceneHostComponent {}

function parseTranslateX(transform: string | null): number {
  const match = /translate\(\s*([+-]?\d+(?:\.\d+)?)/.exec(transform ?? '');
  return match ? Number(match[1]) : 0;
}

function parseBallTransform(transform: string | null): {
  x: number;
  y: number;
  rot: number;
} {
  const tr = /translate\(\s*([+-]?\d+(?:\.\d+)?)\s+([+-]?\d+(?:\.\d+)?)\)/.exec(transform ?? '');
  const rot = /rotate\(\s*([+-]?\d+(?:\.\d+)?)\)/.exec(transform ?? '');
  return {
    x: tr ? Number(tr[1]) : 0,
    y: tr ? Number(tr[2]) : 0,
    rot: rot ? Number(rot[1]) : 0,
  };
}

function snapshotImages(el: HTMLElement): { nodes: SVGImageElement[]; hrefs: (string | null)[] } {
  const nodes = Array.from(el.querySelectorAll('image'));
  return { nodes, hrefs: nodes.map((img) => img.getAttribute('href')) };
}

function visibleCourtSports(el: HTMLElement): string[] {
  const wraps = Array.from(el.querySelectorAll<SVGGElement>('g[data-court-sport]'));
  return wraps
    .filter((wrap) => {
      const clip = wrap.getAttribute('clip-path') ?? '';
      return !clip.includes('-hidden)');
    })
    .map((wrap) => wrap.getAttribute('data-court-sport') ?? '');
}

describe('CourtSceneComponent', () => {
  let originalMatchMedia: typeof window.matchMedia;
  let mockMql: MockMediaQueryList;
  let clock: FakeFrameClock;

  beforeEach(() => {
    originalMatchMedia = window.matchMedia;
    mockMql = createMockMatchMedia(false);
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: () => mockMql as unknown as MediaQueryList,
    });
    clock = new FakeFrameClock();
  });

  afterEach(() => {
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      writable: true,
      value: originalMatchMedia,
    });
  });

  async function setupHost(): Promise<{
    fixture: ReturnType<typeof TestBed.createComponent<AnimatedSceneHostComponent>>;
    el: HTMLElement;
  }> {
    await TestBed.configureTestingModule({
      imports: [AnimatedSceneHostComponent],
      providers: [{ provide: COURT_SCENE_SCHEDULER, useValue: clock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(AnimatedSceneHostComponent);
    await fixture.whenStable();
    return { fixture, el: fixture.nativeElement as HTMLElement };
  }

  it('keeps the exact same <image> nodes and hrefs across full change, interruption, way back, and reduced motion', async () => {
    const { fixture, el } = await setupHost();

    const initial = snapshotImages(el);
    // 3 courts (PADEL, FOOTBALL_5, TENNIS) + 2 distinct ball drawings (yellow, football)
    expect(initial.nodes.length).toBe(5);
    expect(initial.hrefs).toEqual([
      '/art/court-padel.svg',
      '/art/court-football5.svg',
      '/art/court-tennis.svg',
      '/art/ball.svg',
      '/art/ball-football5.svg',
    ]);
    expect(visibleCourtSports(el)).toEqual(['PADEL']);

    const assertSameImages = () => {
      const current = snapshotImages(el);
      expect(current.nodes.length).toBe(initial.nodes.length);
      current.nodes.forEach((node, idx) => {
        expect(node).toBe(initial.nodes[idx]);
      });
      expect(current.hrefs).toEqual(initial.hrefs);
    };

    // 1. Full change: PADEL -> FOOTBALL_5
    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();
    clock.advance(315);
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['PADEL', 'FOOTBALL_5']);

    clock.advance(615);
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5']);

    // 2. Interrupted change: FOOTBALL_5 -> TENNIS, interrupted at 200ms -> PADEL
    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    clock.advance(200);
    assertSameImages();

    fixture.componentInstance.sport.set('PADEL');
    await fixture.whenStable();
    clock.advance(300);
    assertSameImages();
    clock.advance(650);
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['PADEL']);

    // 3. Way back: PADEL -> TENNIS -> PADEL
    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    clock.advance(950);
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['TENNIS']);

    fixture.componentInstance.sport.set('PADEL');
    await fixture.whenStable();
    clock.advance(950);
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['PADEL']);

    // 4. Reduced motion: PADEL -> FOOTBALL_5 -> TENNIS
    mockMql.setMatches(true);
    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5']);

    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    assertSameImages();
    expect(visibleCourtSports(el)).toEqual(['TENNIS']);

    // None of the waiting layers use display: none
    const courtWraps = Array.from(el.querySelectorAll<SVGGElement>('g[data-court-sport]'));
    for (const wrap of courtWraps) {
      expect(wrap.style.display).not.toBe('none');
    }
  });

  it('shows football on first paint when initialized on FOOTBALL_5', async () => {
    await TestBed.configureTestingModule({
      imports: [FootballInitialHostComponent],
      providers: [{ provide: COURT_SCENE_SCHEDULER, useValue: clock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(FootballInitialHostComponent);
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;

    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5']);
    const footballLayer = el.querySelector('g[data-court-layer="FOOTBALL_5"]') as Element;
    expect(footballLayer.getAttribute('transform') || '').toBe('');
  });

  it('pans courts and jumps ball in the right direction for Padel -> Football 5 and back for Tennis -> Padel', async () => {
    const { fixture, el } = await setupHost();

    // Forward: PADEL -> FOOTBALL_5 (dir = +1)
    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();
    expect(clock.pending.size).toBe(1);

    // Mid-jump (t = 315ms, p = 0.5)
    clock.advance(315);
    const padelLayer = el.querySelector('g[data-court-layer="PADEL"]') as Element;
    const footballLayer = el.querySelector('g[data-court-layer="FOOTBALL_5"]') as Element;
    expect(parseTranslateX(padelLayer.getAttribute('transform'))).toBeLessThan(0);
    expect(parseTranslateX(footballLayer.getAttribute('transform'))).toBeGreaterThan(0);

    const yellowBall = el.querySelector('g[data-ball-layer="yellow"]') as Element;
    const midBall = parseBallTransform(yellowBall.getAttribute('transform'));
    expect(midBall.y).toBeLessThan(250); // high in the air
    expect(midBall.rot).toBeGreaterThan(0); // clockwise spin

    const divider = el.querySelector('rect[width="10"]') as Element;
    expect(divider.getAttribute('opacity')).toBe('1');

    // Settle at t = 930ms
    clock.advance(615);
    expect(clock.pending.size).toBe(0);
    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5']);
    expect(divider.getAttribute('opacity')).toBe('0');

    // Switch to TENNIS and settle, then reverse TENNIS -> PADEL (dir = -1)
    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    clock.advance(950);

    fixture.componentInstance.sport.set('PADEL');
    await fixture.whenStable();
    clock.advance(315);

    const tennisLayer = el.querySelector('g[data-court-layer="TENNIS"]') as Element;
    expect(parseTranslateX(tennisLayer.getAttribute('transform'))).toBeGreaterThan(0);
    expect(parseTranslateX(padelLayer.getAttribute('transform'))).toBeLessThan(0);
    const revBall = parseBallTransform(yellowBall.getAttribute('transform'));
    expect(revBall.rot).toBeLessThan(0); // counter-clockwise spin
  });

  it('interrupts mid-flight without queuing or jumping back and cancels frames on destroy', async () => {
    const { fixture, el } = await setupHost();

    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();
    clock.advance(250);
    expect(clock.pending.size).toBe(1);

    // Interrupt mid-flight to TENNIS
    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    expect(clock.cancelledCount).toBe(1);
    expect(clock.pending.size).toBe(1);

    clock.advance(300);
    // Starts directly from last chosen sport (FOOTBALL_5) to TENNIS
    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5', 'TENNIS']);

    // Finish cleanly on TENNIS
    clock.advance(650);
    expect(clock.pending.size).toBe(0);
    expect(visibleCourtSports(el)).toEqual(['TENNIS']);

    // Start another transition and destroy mid-flight: cancels frame, leaves nothing pending
    fixture.componentInstance.sport.set('PADEL');
    await fixture.whenStable();
    expect(clock.pending.size).toBe(1);
    fixture.destroy();
    expect(clock.pending.size).toBe(0);
  });

  it('changes immediately with prefers-reduced-motion initially and when toggled mid-animation', async () => {
    mockMql.matches = true;
    const { fixture, el } = await setupHost();

    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();

    expect(clock.pending.size).toBe(0);
    expect(visibleCourtSports(el)).toEqual(['FOOTBALL_5']);

    // Turn reduced motion off, start transition, then turn reduced motion back on mid-flight
    mockMql.setMatches(false);
    fixture.componentInstance.sport.set('TENNIS');
    await fixture.whenStable();
    clock.advance(200);
    expect(clock.pending.size).toBe(1);

    mockMql.setMatches(true);
    expect(clock.pending.size).toBe(0);
    expect(visibleCourtSports(el)).toEqual(['TENNIS']);
  });

  it('cycles to next sport of the club on ball click, bounces in place for 1 sport, and stays hidden from tab/a11y', async () => {
    const { fixture, el } = await setupHost();

    const svg = el.querySelector('svg') as SVGSVGElement;
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.getAttribute('focusable')).toBe('false');

    const ballHit = el.querySelector('g[data-ball-layer="yellow"].court-scene-hit') as SVGGElement;
    expect(ballHit.getAttribute('tabindex')).toBeNull();
    expect(ballHit.getAttribute('role')).toBeNull();

    // 3 sports: PADEL -> FOOTBALL_5
    ballHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.requested).toEqual(['FOOTBALL_5']);

    // 2 sports (PADEL + TENNIS): skips FOOTBALL_5 and emits TENNIS
    fixture.componentInstance.clubSports.set(['PADEL', 'TENNIS']);
    await fixture.whenStable();
    ballHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.requested).toEqual(['FOOTBALL_5', 'TENNIS']);

    // 1 sport: does NOT emit next sport, bounces in place instead
    fixture.componentInstance.clubSports.set(['PADEL']);
    await fixture.whenStable();
    ballHit.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(fixture.componentInstance.requested).toEqual(['FOOTBALL_5', 'TENNIS']);
    expect(clock.pending.size).toBe(1);

    clock.advance(320);
    const bouncePos = parseBallTransform(ballHit.getAttribute('transform'));
    expect(bouncePos.y).toBeLessThan(250);
    clock.advance(650);
    expect(clock.pending.size).toBe(0);
  });

  it('generates unique SVG clipPath IDs across multiple instances', async () => {
    await TestBed.configureTestingModule({
      imports: [MultiSceneHostComponent],
      providers: [{ provide: COURT_SCENE_SCHEDULER, useValue: clock }],
    }).compileComponents();

    const fixture = TestBed.createComponent(MultiSceneHostComponent);
    await fixture.whenStable();

    const ids = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('clipPath'),
    ).map((cp) => cp.id);
    expect(ids.length).toBeGreaterThanOrEqual(6);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
