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

export type DialogSize = 'sm' | 'md' | 'lg';

let nextDialogId = 0;

@Component({
  selector: 'app-dialog',
  imports: [CdkTrapFocus, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (open()) {
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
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
          [attr.aria-describedby]="description() ? descriptionId : null"
          [cdkTrapFocus]="true"
          [cdkTrapFocusAutoCapture]="true"
          [class]="panelClasses()"
        >
          <div class="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
            <div class="min-w-0">
              <h2 [id]="titleId" class="text-title text-ink">
                {{ title() }}
              </h2>
              @if (description()) {
                <p [id]="descriptionId" class="mt-1 text-small text-muted">
                  {{ description() }}
                </p>
              }
            </div>

            <button
              type="button"
              [attr.aria-label]="'a11y.close' | transloco"
              (click)="close()"
              class="-mt-1 -mr-2 inline-flex h-[2.75rem] w-[2.75rem] shrink-0 items-center justify-center rounded-[var(--radius-ui)] text-ink transition-colors duration-[var(--motion-fast)] hover:bg-taken"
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

          <div class="max-h-[calc(100dvh-13rem)] overflow-y-auto px-6 py-4">
            <ng-content />
          </div>

          <div
            class="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4 empty:hidden"
          >
            <ng-content select="[dialog-footer]" />
          </div>
        </div>
      </div>
    }
  `,
})
export class DialogComponent {
  private readonly overlayStack = inject(OverlayStackService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly uid = ++nextDialogId;
  protected readonly titleId = `doblepared-dialog-title-${this.uid}`;
  protected readonly descriptionId = `doblepared-dialog-desc-${this.uid}`;

  readonly open = model(false);
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly size = input<DialogSize>('md');
  readonly closeOnBackdrop = input(true);

  readonly closed = output<void>();

  private layerHandle: OverlayLayerHandle | null = null;

  protected readonly panelClasses = computed(() => {
    const widthClass =
      this.size() === 'sm' ? 'max-w-sm' : this.size() === 'lg' ? 'max-w-2xl' : 'max-w-lg';
    return `relative z-10 w-full ${widthClass} rounded-[var(--radius-overlay)] border-2 border-ink bg-surface text-ink shadow-[var(--shadow-float)]`;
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
