import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { BookingStatus } from '../../../api/models/booking-status';

export type StatusTagTone = 'success' | 'warn' | 'danger' | 'info' | 'neutral';

const BOOKING_STATUS_TONE: Record<BookingStatus, StatusTagTone> = {
  CONFIRMED: 'success',
  COMPLETED: 'success',
  PENDING_PAYMENT: 'warn',
  NO_SHOW: 'danger',
  CANCELLED: 'danger',
  EXPIRED: 'neutral',
};

@Component({
  selector: 'app-status-tag',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span [class]="tagClasses()">
      <span [class]="dotClasses()" aria-hidden="true"></span>
      <span>
        @if (label()) {
          {{ label() }}
        } @else if (bookingStatus(); as status) {
          {{ 'ui.status.' + status | transloco }}
        } @else {
          <ng-content />
        }
      </span>
    </span>
  `,
})
export class StatusTagComponent {
  readonly bookingStatus = input<BookingStatus | null>(null);
  readonly tone = input<StatusTagTone | null>(null);
  readonly label = input<string>('');

  protected readonly resolvedTone = computed<StatusTagTone>(() => {
    const explicit = this.tone();
    if (explicit) {
      return explicit;
    }
    const status = this.bookingStatus();
    return status ? BOOKING_STATUS_TONE[status] : 'neutral';
  });

  protected readonly tagClasses = computed(() => {
    const base =
      'inline-flex items-center gap-1.5 rounded-[var(--radius-control)] border px-2 py-0.5 type-small font-semibold whitespace-nowrap';

    switch (this.resolvedTone()) {
      case 'success':
        return `${base} border-turf/35 bg-turf-tint text-turf`;
      case 'warn':
        return `${base} border-warn/40 bg-held text-warn`;
      case 'danger':
        return `${base} border-danger/35 bg-danger-tint text-danger`;
      case 'info':
        return `${base} border-court/35 bg-court-tint text-court-strong`;
      case 'neutral':
        return `${base} border-line bg-taken text-muted`;
    }
  });

  protected readonly dotClasses = computed(() => {
    const base = 'inline-block h-2 w-2 shrink-0';
    switch (this.resolvedTone()) {
      case 'success':
        return `${base} rounded-full bg-turf`;
      case 'warn':
        return `${base} rotate-45 bg-warn`;
      case 'danger':
        return `${base} bg-danger`;
      case 'info':
        return `${base} rounded-full bg-court`;
      case 'neutral':
        return `${base} rounded-full bg-muted`;
    }
  });
}
