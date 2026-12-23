import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Sport } from '../../../api/models/sport';

const PLAN_ART: Record<Sport, string> = {
  PADEL: '/art/plan-padel.svg',
  FOOTBALL_5: '/art/plan-football5.svg',
  TENNIS: '/art/plan-tennis.svg',
};

const PLAN_BG: Record<Sport, string> = {
  PADEL: 'bg-court',
  FOOTBALL_5: 'bg-turf',
  TENNIS: 'bg-clay',
};

@Component({
  selector: 'app-court-plan',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'block min-w-0',
  },
  template: `
    @if (monochrome()) {
      <div class="flex h-full w-full items-center justify-center">
        @switch (sport()) {
          @case ('FOOTBALL_5') {
            <svg
              aria-hidden="true"
              viewBox="0 0 480 280"
              class="h-full w-full"
              fill="none"
            >
              <g stroke="var(--color-line)" stroke-width="5">
                <rect x="40" y="40" width="400" height="200" />
                <path
                  d="M240 40V240M40 65A60 60 0 0 1 100 125V155A60 60 0 0 1 40 215M440 65A60 60 0 0 0 380 125V155A60 60 0 0 0 440 215"
                />
                <circle cx="240" cy="140" r="32" />
              </g>
              <circle cx="240" cy="140" r="6" fill="var(--color-line)" />
            </svg>
          }
          @case ('TENNIS') {
            <svg
              aria-hidden="true"
              viewBox="0 0 480 280"
              class="h-full w-full"
              fill="none"
            >
              <g stroke="var(--color-line)" stroke-width="5">
                <rect x="28" y="47" width="424" height="186" />
                <path d="M28 70H452M28 210H452M126 70V210M354 70V210M126 140H354" />
              </g>
              <path d="M240 36V244" stroke="var(--color-line)" stroke-width="8" />
            </svg>
          }
          @default {
            <svg
              aria-hidden="true"
              viewBox="0 0 480 280"
              class="h-full w-full"
              fill="none"
            >
              <g stroke="var(--color-line)" stroke-width="5">
                <rect x="40" y="40" width="400" height="200" />
                <path d="M101 40V240M379 40V240M101 140H379" />
              </g>
              <path d="M240 30V250" stroke="var(--color-line)" stroke-width="8" />
            </svg>
          }
        }
      </div>
    } @else {
      <div [class]="containerClass()">
        <img
          [src]="assetPath()"
          alt=""
          class="h-full w-full object-contain"
          loading="lazy"
          decoding="async"
        />
      </div>
    }
  `,
})
export class CourtPlanComponent {
  readonly sport = input.required<Sport>();
  readonly monochrome = input(false);

  protected readonly assetPath = computed(() => PLAN_ART[this.sport()]);
  protected readonly containerClass = computed(
    () => `flex h-full w-full items-center justify-center overflow-hidden ${PLAN_BG[this.sport()]}`,
  );
}
