import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  Directive,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { EmptyStateComponent } from '../empty-state/empty-state.component';
import { SkeletonComponent } from '../skeleton/skeleton.component';

export interface DataTableColumn<T> {
  readonly key: string;
  readonly header: string;
  readonly align?: 'left' | 'right';
  readonly numeric?: boolean;
  readonly accessor?: (row: T) => string | number | null | undefined;
}

export interface DataTableCellContext<T> {
  readonly $implicit: T;
  readonly row: T;
  readonly column: DataTableColumn<T>;
}

@Directive({
  selector: 'ng-template[appTableCell]',
})
export class TableCellDirective<T = unknown> {
  readonly appTableCell = input.required<string>();
  readonly templateRef = inject<TemplateRef<DataTableCellContext<T>>>(TemplateRef);
}

@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, SkeletonComponent, EmptyStateComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (loading()) {
      <app-skeleton variant="row" [count]="5" />
    } @else if (rows().length === 0) {
      <app-empty-state [title]="emptyTitle()" [description]="emptyDescription()" />
    } @else {
      <div
        tabindex="0"
        role="region"
        [attr.aria-label]="caption() || null"
        class="w-full overflow-x-auto border border-line bg-surface"
      >
        <table class="w-full border-collapse text-left">
          @if (caption()) {
            <caption class="sr-only">{{ caption() }}</caption>
          }
          <thead>
            <tr class="border-b border-line bg-bg">
              @for (col of columns(); track col.key) {
                <th
                  scope="col"
                  class="px-4 py-3 text-small font-semibold whitespace-nowrap text-muted"
                  [class.text-right]="col.align === 'right'"
                >
                  {{ col.header }}
                </th>
              }
            </tr>
          </thead>
          <tbody class="divide-y divide-line">
            @for (row of rows(); track trackRow($index, row)) {
              <tr class="transition-colors duration-[var(--motion-fast)] hover:bg-bg/70">
                @for (col of columns(); track col.key) {
                  <td
                    class="px-4 py-3 text-small text-ink"
                    [class.text-right]="col.align === 'right'"
                    [class.tabular-nums]="col.numeric"
                    [class.whitespace-nowrap]="col.numeric"
                  >
                    @if (cellTemplateFor(col.key); as tpl) {
                      <ng-container
                        [ngTemplateOutlet]="tpl"
                        [ngTemplateOutletContext]="{ $implicit: row, row: row, column: col }"
                      />
                    } @else {
                      {{ readCellValue(row, col) }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class DataTableComponent<T> {
  readonly columns = input.required<readonly DataTableColumn<T>[]>();
  readonly rows = input.required<readonly T[]>();
  readonly caption = input<string>('');
  readonly loading = input(false);
  readonly emptyTitle = input<string>('');
  readonly emptyDescription = input<string>('');
  readonly trackByFn = input<(index: number, row: T) => unknown>();

  private readonly cellTemplates = contentChildren(TableCellDirective<T>);

  private readonly templateMap = computed(() => {
    const map = new Map<string, TemplateRef<DataTableCellContext<T>>>();
    for (const dir of this.cellTemplates()) {
      map.set(dir.appTableCell(), dir.templateRef);
    }
    return map;
  });

  protected cellTemplateFor(key: string): TemplateRef<DataTableCellContext<T>> | undefined {
    return this.templateMap().get(key);
  }

  protected trackRow(index: number, row: T): unknown {
    const fn = this.trackByFn();
    return fn ? fn(index, row) : index;
  }

  protected readCellValue(row: T, col: DataTableColumn<T>): string {
    if (col.accessor) {
      const value = col.accessor(row);
      return value === null || value === undefined ? '' : String(value);
    }
    const record = row as Record<string, unknown>;
    const raw = record[col.key];
    return raw === null || raw === undefined ? '' : String(raw);
  }
}
