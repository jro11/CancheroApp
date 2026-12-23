import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Sport } from '../../../api/models/sport';

export interface SportTabOption {
  readonly value: Sport | null;
  readonly labelKey: string;
}

@Component({
  selector: 'app-sport-tabs',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="group"
      [attr.aria-label]="ariaLabel() || ('ui.sports.filterLabel' | transloco)"
      class="flex flex-wrap gap-x-0 border-b-[3px] border-ink min-[700px]:gap-x-5"
    >
      @for (tab of tabs(); track tab.value ?? 'ALL') {
        <button
          type="button"
          [attr.aria-pressed]="selected() === tab.value ? 'true' : 'false'"
          (click)="select(tab.value)"
          class="min-h-[2.75rem] border-0 px-3.5 text-tab transition-colors duration-[var(--motion-fast)] ease-[var(--motion-ease)]"
          [class.bg-ink]="selected() === tab.value"
          [class.text-surface]="selected() === tab.value"
          [class.bg-transparent]="selected() !== tab.value"
          [class.text-ink]="selected() !== tab.value"
          [class.hover:bg-taken]="selected() !== tab.value"
        >
          {{ tab.labelKey | transloco }}
        </button>
      }
    </div>
  `,
})
export class SportTabsComponent {
  readonly sports = input.required<readonly Sport[]>();
  readonly selected = model<Sport | null>(null);
  readonly showAll = input(false);
  readonly ariaLabel = input<string>('');

  protected readonly tabs = computed<readonly SportTabOption[]>(() => {
    const items: SportTabOption[] = [];
    if (this.showAll()) {
      items.push({ value: null, labelKey: 'ui.sports.ALL' });
    }
    for (const sport of this.sports()) {
      items.push({ value: sport, labelKey: `ui.sports.${sport}` });
    }
    return items;
  });

  protected select(value: Sport | null): void {
    if (this.selected() !== value) {
      this.selected.set(value);
    }
  }
}
