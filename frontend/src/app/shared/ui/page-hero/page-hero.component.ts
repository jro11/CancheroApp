import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

@Component({
  selector: 'app-page-hero',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      data-focus-surface="dark"
      class="relative overflow-hidden bg-court pt-10 pb-9 text-surface min-[700px]:pt-14 min-[700px]:pb-9"
    >
      <div class="court-container relative z-10">
        <div class="flex flex-wrap items-end justify-between gap-x-3 gap-y-4">
          <div class="min-w-[min(12rem,100%)] max-w-full flex-1">
            @if (eyebrow()) {
              <p class="mb-2 text-small font-bold tracking-wider text-surface/90 uppercase">
                {{ eyebrow() }}
              </p>
            }

            <h1 [class]="headingClass()">
              {{ title() }}
            </h1>

            @if (subtitle()) {
              <p class="mt-3 max-w-2xl text-body text-surface/95">
                {{ subtitle() }}
              </p>
            }

            <div class="mt-5 empty:hidden">
              <ng-content />
            </div>
          </div>

          @if (showBall()) {
            <img
              src="/art/ball.svg"
              alt=""
              class="-mb-4 ml-auto w-[3.5rem] shrink-0 select-none min-[360px]:w-[4.5rem] min-[700px]:-mb-[1.125rem] min-[700px]:w-[6.875rem]"
              decoding="async"
            />
          }
        </div>
      </div>

      <span
        aria-hidden="true"
        class="pointer-events-none absolute inset-x-0 bottom-[0.875rem] h-[0.375rem] bg-surface"
      ></span>
    </section>
  `,
})
export class PageHeroComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>('');
  readonly eyebrow = input<string>('');
  readonly showBall = input(true);
  readonly compactTitle = input<boolean | undefined>(undefined);

  protected readonly headingClass = computed(() => {
    const isLong = this.compactTitle() ?? this.title().length > 24;
    return isLong ? 'text-hero-long text-surface' : 'text-hero text-surface';
  });
}
