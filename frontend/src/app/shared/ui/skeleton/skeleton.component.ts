import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

export type SkeletonVariant = 'line' | 'slot' | 'row' | 'card';

@Component({
  selector: 'app-skeleton',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="status"
      aria-busy="true"
      [attr.aria-label]="label() || ('a11y.loading' | transloco)"
      [class]="containerClasses()"
    >
      <span class="sr-only">{{ label() || ('a11y.loading' | transloco) }}</span>
      @for (idx of items(); track idx) {
        @switch (variant()) {
          @case ('slot') {
            <div
              aria-hidden="true"
              class="min-h-[4.125rem] animate-pulse rounded-[var(--radius-ui)] bg-taken"
            ></div>
          }
          @case ('row') {
            <div
              aria-hidden="true"
              class="flex items-center justify-between gap-4 border-b border-line bg-surface px-4 py-3"
            >
              <div class="h-4 w-24 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
              <div class="h-4 flex-1 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
              <div class="h-4 w-20 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
            </div>
          }
          @case ('card') {
            <div aria-hidden="true" class="flex flex-col gap-3 bg-surface">
              <div class="h-[10.625rem] w-full animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
              <div class="h-6 w-2/3 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
              <div class="h-4 w-3/4 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
              <div class="h-4 w-1/2 animate-pulse rounded-[var(--radius-ui)] bg-taken"></div>
            </div>
          }
          @default {
            <div
              aria-hidden="true"
              class="h-4 animate-pulse rounded-[var(--radius-ui)] bg-taken"
              [style.width]="width() || (idx === items().length - 1 && items().length > 1 ? '68%' : '100%')"
              [style.height]="height() || null"
            ></div>
          }
        }
      }
    </div>
  `,
})
export class SkeletonComponent {
  readonly variant = input<SkeletonVariant>('line');
  readonly count = input(3);
  readonly width = input<string>('');
  readonly height = input<string>('');
  readonly label = input<string>('');

  protected readonly items = computed(() =>
    Array.from({ length: Math.max(1, this.count()) }, (_, i) => i),
  );

  protected readonly containerClasses = computed(() => {
    switch (this.variant()) {
      case 'slot':
        return 'grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4';
      case 'row':
        return 'border-t border-x border-line bg-surface';
      case 'card':
        return 'grid grid-cols-[repeat(auto-fill,minmax(min(20rem,100%),1fr))] gap-x-6 gap-y-9';
      default:
        return 'flex flex-col gap-2.5';
    }
  });
}
