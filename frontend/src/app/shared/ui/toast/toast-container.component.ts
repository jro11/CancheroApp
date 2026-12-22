import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ToastItem, ToastService } from '../../../core/ui/toast.service';

@Component({
  selector: 'app-toast-container',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="pointer-events-none fixed right-4 bottom-4 left-4 z-50 flex flex-col items-end gap-2 sm:left-auto sm:w-96"
      aria-live="polite"
      aria-relevant="additions text"
    >
      @for (toast of toastService.toasts(); track toast.id) {
        <div
          [attr.role]="toast.tone === 'error' ? 'alert' : 'status'"
          [attr.aria-live]="toast.tone === 'error' ? 'assertive' : 'polite'"
          [class]="toastClasses(toast)"
        >
          <span [class]="accentClasses(toast)" aria-hidden="true"></span>
          <div class="min-w-0 flex-1 py-2.5 pl-3">
            @if (toast.title) {
              <p class="type-small font-semibold text-ink">{{ toast.title }}</p>
            }
            <p class="type-small text-ink">{{ toast.message }}</p>
          </div>
          <button
            type="button"
            [attr.aria-label]="'a11y.close' | transloco"
            (click)="toastService.dismiss(toast.id)"
            class="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center text-ink transition-colors duration-[var(--motion-fast)] hover:bg-bg"
          >
            <svg aria-hidden="true" class="h-4 w-4" viewBox="0 0 16 16" fill="none">
              <path
                d="M4 4L12 12M12 4L4 12"
                stroke="currentColor"
                stroke-width="1.75"
                stroke-linecap="square"
              />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);

  protected toastClasses(toast: ToastItem): string {
    const borderTone =
      toast.tone === 'error'
        ? 'border-danger/40'
        : toast.tone === 'success'
          ? 'border-turf/40'
          : toast.tone === 'warning'
            ? 'border-warn/40'
            : 'border-control';

    return `pointer-events-auto flex w-full items-stretch overflow-hidden rounded-[var(--radius-control)] border ${borderTone} bg-surface shadow-[var(--shadow-float)]`;
  }

  protected accentClasses(toast: ToastItem): string {
    const color =
      toast.tone === 'error'
        ? 'bg-danger'
        : toast.tone === 'success'
          ? 'bg-turf'
          : toast.tone === 'warning'
            ? 'bg-warn'
            : 'bg-court';

    return `w-1.5 shrink-0 ${color}`;
  }
}
