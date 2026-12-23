import { CdkTrapFocus } from '@angular/cdk/a11y';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { OverlayLayerHandle, OverlayStackService } from '../../../core/ui/overlay-stack.service';

export type DrawerSide = 'right' | 'left';

let nextDrawerId = 0;

@Component({
  selector: 'app-drawer',
  imports: [CdkTrapFocus, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div
        class="fixed inset-0 z-50 flex"
        [class.justify-end]="side() === 'right'"
        [class.justify-start]="side() === 'left'"
      >
        <button
          type="button"
          tabindex="-1"
          aria-hidden="true"
          class="fixed inset-0 bg-[var(--color-backdrop)]"
          (click)="onBackdropClick()"
        ></button>
        <div
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
          [cdkTrapFocus]="true"
          [cdkTrapFocusAutoCapture]="true"
          [class]="panelClasses()"
        >
          <div class="flex items-center justify-between gap-4 border-b border-line px-4 py-3 sm:px-6">
            <h2 [id]="titleId" class="text-title truncate text-ink">
              {{ title() }}
            </h2>

            <button
              type="button"
              [attr.aria-label]="'a11y.close' | transloco"
              (click)="close()"
              class="-mr-2 inline-flex h-[2.75rem] w-[2.75rem] shrink-0 items-center justify-center rounded-[var(--radius-ui)] text-ink transition-colors duration-[var(--motion-fast)] hover:bg-taken"
            >
              <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 20 20" fill="none">
                <path
                  d="M5 5L15 15M15 5L5 15"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="square"
                />
              </svg>
            </button>
          </div>

          <div class="flex-1 overflow-y-auto px-4 py-4 sm:px-6">
            <ng-content />
          </div>

          <div
            class="flex flex-wrap items-center justify-end gap-3 border-t border-line px-4 py-3 sm:px-6 empty:hidden"
          >
            <ng-content select="[drawer-footer]" />
          </div>
        </div>
      </div>
    }
  `,
})
export class DrawerComponent {
  private readonly overlayStack = inject(OverlayStackService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly uid = ++nextDrawerId;
  protected readonly titleId = `doblepared-drawer-title-${this.uid}`;

  readonly open = model(false);
  readonly title = input.required<string>();
  readonly side = input<DrawerSide>('right');
  readonly closeOnBackdrop = input(true);

  readonly closed = output<void>();

  private layerHandle: OverlayLayerHandle | null = null;

  protected readonly panelClasses = computed(() => {
    const borderSide = this.side() === 'right' ? 'border-l-2' : 'border-r-2';
    return `relative z-10 flex h-dvh w-full max-w-md flex-col ${borderSide} border-ink bg-surface text-ink shadow-[var(--shadow-float)]`;
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.layerHandle) {
        this.layerHandle = this.overlayStack.push({
          lockScroll: true,
          close: () => this.close(),
        });
      } else if (!isOpen && this.layerHandle) {
        const handle = this.layerHandle;
        this.layerHandle = null;
        handle.pop(true);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.layerHandle) {
        const handle = this.layerHandle;
        this.layerHandle = null;
        handle.pop(false);
      }
    });
  }

  close(): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    this.closed.emit();
  }

  protected onBackdropClick(): void {
    if (this.closeOnBackdrop()) {
      this.close();
    }
  }
}
