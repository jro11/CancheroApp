import { CdkTrapFocus } from '@angular/cdk/a11y';
import { DOCUMENT } from '@angular/common';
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
              <h2 [id]="titleId" class="type-title text-ink">
                {{ title() }}
              </h2>
              @if (description()) {
                <p [id]="descriptionId" class="mt-1 type-small text-muted">
                  {{ description() }}
                </p>
              }
            </div>

            <button
              type="button"
              [attr.aria-label]="'a11y.close' | transloco"
              (click)="close()"
              class="-mt-1 -mr-2 inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[var(--radius-control)] text-ink transition-colors duration-[var(--motion-fast)] hover:bg-bg"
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

          <div class="flex flex-wrap items-center justify-end gap-3 border-t border-line px-6 py-4 empty:hidden">
            <ng-content select="[dialog-footer]" />
          </div>
        </div>
      </div>
    }
  `,
})
export class DialogComponent {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  private readonly uid = ++nextDialogId;
  protected readonly titleId = `canchero-dialog-title-${this.uid}`;
  protected readonly descriptionId = `canchero-dialog-desc-${this.uid}`;

  readonly open = model(false);
  readonly title = input.required<string>();
  readonly description = input<string>('');
  readonly size = input<DialogSize>('md');
  readonly closeOnBackdrop = input(true);

  readonly closed = output<void>();

  private previouslyFocused: HTMLElement | null = null;
  private wasOpen = false;
  private escapeListener: ((event: KeyboardEvent) => void) | null = null;

  protected readonly panelClasses = computed(() => {
    const widthClass =
      this.size() === 'sm' ? 'max-w-sm' : this.size() === 'lg' ? 'max-w-2xl' : 'max-w-lg';
    return `relative z-10 w-full ${widthClass} rounded-[var(--radius-dialog)] border border-line bg-surface text-ink shadow-[var(--shadow-float)]`;
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.wasOpen) {
        this.wasOpen = true;
        this.onOpened();
      } else if (!isOpen && this.wasOpen) {
        this.wasOpen = false;
        this.onClosed(true);
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.wasOpen) {
        this.wasOpen = false;
        this.onClosed(false);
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

  private onOpened(): void {
    const active = this.document.activeElement;
    this.previouslyFocused = active instanceof HTMLElement ? active : null;
    this.document.body.style.overflow = 'hidden';

    this.escapeListener = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        this.close();
      }
    };
    this.document.addEventListener('keydown', this.escapeListener);
  }

  private onClosed(restoreFocus: boolean): void {
    this.document.body.style.overflow = '';

    if (this.escapeListener) {
      this.document.removeEventListener('keydown', this.escapeListener);
      this.escapeListener = null;
    }

    const target = this.previouslyFocused;
    this.previouslyFocused = null;
    if (restoreFocus && target && target.isConnected) {
      queueMicrotask(() => target.focus());
    }
  }
}
