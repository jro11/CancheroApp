import { Listbox, Option } from '@angular/aria/listbox';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { FieldComponent } from '../field/field.component';

export interface SelectOption<T = string> {
  readonly value: T;
  readonly label: string;
  readonly disabled?: boolean;
}

let nextSelectId = 0;

@Component({
  selector: 'app-select',
  imports: [CdkOverlayOrigin, CdkConnectedOverlay, Listbox, Option, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="relative w-full" cdkOverlayOrigin #triggerOrigin="cdkOverlayOrigin">
      <button
        #triggerBtn
        type="button"
        role="combobox"
        [id]="controlId()"
        [disabled]="disabled()"
        [attr.aria-expanded]="open()"
        aria-haspopup="listbox"
        [attr.aria-controls]="listboxId"
        [attr.aria-describedby]="describedBy()"
        [attr.aria-invalid]="isInvalid() ? 'true' : null"
        [attr.aria-label]="ariaLabel() || null"
        [class]="triggerClasses()"
        (click)="toggle()"
        (keydown)="onTriggerKeydown($event)"
      >
        <span class="truncate" [class.text-muted]="!selectedOption()">
          {{ selectedOption()?.label ?? (placeholder() || ('ui.selectPlaceholder' | transloco)) }}
        </span>
        <svg
          aria-hidden="true"
          class="h-4 w-4 shrink-0 text-muted transition-transform duration-[var(--motion-fast)]"
          [class.rotate-180]="open()"
          viewBox="0 0 16 16"
          fill="none"
        >
          <path
            d="M4 6L8 10L12 6"
            stroke="currentColor"
            stroke-width="1.75"
            stroke-linecap="square"
          />
        </svg>
      </button>

      <ng-template
        cdkConnectedOverlay
        [cdkConnectedOverlayOrigin]="triggerOrigin"
        [cdkConnectedOverlayOpen]="open()"
        [cdkConnectedOverlayWidth]="panelWidth()"
        [cdkConnectedOverlayPositions]="positions"
        [cdkConnectedOverlayHasBackdrop]="true"
        cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
        (backdropClick)="close(false)"
        (overlayKeydown)="onOverlayKeydown($event)"
      >
        <div
          ngListbox
          #listbox="ngListbox"
          [id]="listboxId"
          [value]="listboxValue()"
          (valueChange)="onListboxValueChange($event)"
          [multi]="false"
          orientation="vertical"
          [wrap]="true"
          focusMode="roving"
          selectionMode="explicit"
          class="max-h-64 overflow-y-auto rounded-[var(--radius-control)] border border-control bg-surface py-1 shadow-[var(--shadow-float)]"
        >
          @for (option of options(); track option.value) {
            <div
              ngOption
              [value]="option.value"
              [label]="option.label"
              [disabled]="option.disabled ?? false"
              class="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-[1rem] leading-6 text-ink transition-colors duration-[var(--motion-fast)] hover:bg-bg focus-visible:bg-court-tint focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:opacity-60 aria-selected:bg-court-tint aria-selected:font-semibold aria-selected:text-court-strong"
            >
              <span class="truncate">{{ option.label }}</span>
              @if (value() === option.value) {
                <svg aria-hidden="true" class="h-4 w-4 shrink-0 text-court" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3.5 8.5L6.5 11.5L12.5 4.5"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="square"
                  />
                </svg>
              }
            </div>
          }
        </div>
      </ng-template>
    </div>
  `,
})
export class SelectComponent<T = string> {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly field = inject(FieldComponent, { optional: true });
  private readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');
  private readonly listbox = viewChild<Listbox<T>>('listbox');

  private escapeListener: ((event: KeyboardEvent) => void) | null = null;

  private readonly uid = ++nextSelectId;
  protected readonly listboxId = `canchero-listbox-${this.uid}`;

  readonly id = input<string>('');
  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly value = model<T | null>(null);
  readonly placeholder = input<string>('');
  readonly disabled = input(false);
  readonly invalid = input<boolean | undefined>(undefined);
  readonly ariaLabel = input<string>('');

  protected readonly open = signal(false);
  protected readonly panelWidth = signal<number>(240);

  protected readonly controlId = computed(
    () => this.id() || this.field?.controlId() || `canchero-select-${this.uid}`,
  );
  protected readonly describedBy = computed(() => this.field?.describedBy() ?? null);
  protected readonly isInvalid = computed(() => this.invalid() ?? this.field?.hasError() ?? false);

  protected readonly selectedOption = computed(
    () => this.options().find((opt) => opt.value === this.value()) ?? null,
  );

  protected readonly listboxValue = computed<T[]>(() => {
    const current = this.value();
    return current === null || current === undefined ? [] : [current];
  });

  protected readonly positions: ConnectedPosition[] = [
    {
      originX: 'start',
      originY: 'bottom',
      overlayX: 'start',
      overlayY: 'top',
      offsetY: 4,
    },
    {
      originX: 'start',
      originY: 'top',
      overlayX: 'start',
      overlayY: 'bottom',
      offsetY: -4,
    },
  ];

  protected readonly triggerClasses = computed(() => {
    const borderClass = this.isInvalid()
      ? 'border-danger focus:border-danger'
      : 'border-control focus:border-court';

    return [
      'flex min-h-[44px] w-full items-center justify-between gap-2 rounded-[var(--radius-control)] border bg-surface px-3 py-2.5 text-left text-[1rem] leading-6 text-ink',
      'transition-[border-color,background-color] duration-[var(--motion-fast)] ease-[var(--motion-ease)]',
      'disabled:cursor-not-allowed disabled:bg-taken disabled:text-muted',
      borderClass,
    ].join(' ');
  });

  constructor() {
    effect(() => {
      if (this.open()) {
        if (!this.escapeListener) {
          this.escapeListener = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              this.close(true);
            }
          };
          this.document.addEventListener('keydown', this.escapeListener);
        }
      } else if (this.escapeListener) {
        this.document.removeEventListener('keydown', this.escapeListener);
        this.escapeListener = null;
      }
    });

    this.destroyRef.onDestroy(() => {
      if (this.escapeListener) {
        this.document.removeEventListener('keydown', this.escapeListener);
        this.escapeListener = null;
      }
    });
  }

  protected toggle(): void {
    if (this.disabled()) {
      return;
    }
    if (this.open()) {
      this.close(true);
    } else {
      this.openPanel();
    }
  }

  protected openPanel(): void {
    const el = this.triggerBtn()?.nativeElement;
    if (el) {
      this.panelWidth.set(Math.max(el.getBoundingClientRect().width, 180));
    }
    this.open.set(true);
    queueMicrotask(() => {
      const lb = this.listbox();
      if (!lb) {
        return;
      }
      const selectedIdx = this.options().findIndex((opt) => opt.value === this.value());
      if (selectedIdx >= 0) {
        lb.gotoIndex(selectedIdx);
      } else {
        lb.gotoFirst();
      }
      const focusTarget =
        lb.element.querySelector<HTMLElement>('[tabindex="0"]') ??
        lb.element.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])');
      focusTarget?.focus();
    });
  }

  protected close(restoreFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    this.open.set(false);
    if (restoreFocus) {
      queueMicrotask(() => this.triggerBtn()?.nativeElement.focus());
    }
  }

  protected onListboxValueChange(values: T[]): void {
    if (values.length > 0) {
      this.value.set(values[0]);
      this.close(true);
    }
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (!this.open()) {
        this.openPanel();
      }
    } else if (event.key === 'Escape' && this.open()) {
      event.preventDefault();
      this.close(true);
    }
  }

  protected onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close(true);
    } else if (event.key === 'Tab') {
      this.close(false);
    }
  }
}
