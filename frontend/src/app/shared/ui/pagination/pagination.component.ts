import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { ButtonComponent } from '../button/button.component';

@Component({
  selector: 'app-pagination',
  imports: [ButtonComponent, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav
      [attr.aria-label]="'a11y.pagination' | transloco"
      class="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface px-4 py-3"
    >
      <p class="text-small tabular-nums text-muted">
        @if (totalItems() > 0) {
          {{ 'ui.pageSummary' | transloco: { from: rangeStart(), to: rangeEnd(), total: totalItems() } }}
        } @else {
          0
        }
      </p>

      <div class="flex flex-wrap items-center gap-2">
        <span class="text-small tabular-nums text-muted">
          {{ 'ui.pageNumber' | transloco: { current: page() + 1, total: totalPages() } }}
        </span>

        <app-button
          variant="secondary"
          size="sm"
          [disabled]="!hasPrevious()"
          (click)="goTo(page() - 1)"
        >
          {{ 'ui.previous' | transloco }}
        </app-button>

        <app-button
          variant="secondary"
          size="sm"
          [disabled]="!hasNext()"
          (click)="goTo(page() + 1)"
        >
          {{ 'ui.next' | transloco }}
        </app-button>
      </div>
    </nav>
  `,
})
export class PaginationComponent {
  /** Zero-based page index, matching OpenAPI `page`. */
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalItems = input.required<number>();

  readonly pageChange = output<number>();

  protected readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / Math.max(1, this.pageSize()))),
  );
  protected readonly hasPrevious = computed(() => this.page() > 0);
  protected readonly hasNext = computed(() => this.page() + 1 < this.totalPages());

  protected readonly rangeStart = computed(() =>
    this.totalItems() === 0 ? 0 : this.page() * this.pageSize() + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(this.totalItems(), (this.page() + 1) * this.pageSize()),
  );

  protected goTo(nextPage: number): void {
    if (nextPage >= 0 && nextPage < this.totalPages() && nextPage !== this.page()) {
      this.pageChange.emit(nextPage);
    }
  }
}
