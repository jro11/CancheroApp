import { Listbox, Option } from '@angular/aria/listbox';
import {
  CdkConnectedOverlay,
  CdkOverlayOrigin,
  ConnectedPosition,
} from '@angular/cdk/overlay';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { OverlayLayerHandle, OverlayStackService } from '../../../core/ui/overlay-stack.service';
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
          class="max-h-64 overflow-y-auto rounded-[var(--radius-ui)] border-2 border-ink bg-surface py-1 shadow-[var(--shadow-float)]"
        >
          @for (option of options(); track option.value) {
            <div
              ngOption
              [value]="option.value"
              [label]="option.label"
              [disabled]="option.disabled ?? false"
              class="flex min-h-[2.75rem] cursor-pointer items-center justify-between gap-2 px-3 py-2 text-body text-ink transition-colors duration-[var(--motion-fast)] hover:bg-taken focus-visible:bg-taken focus-visible:outline-none aria-disabled:cursor-not-allowed aria-disabled:text-muted aria-disabled:opacity-60 aria-selected:bg-ink aria-selected:font-semibold aria-selected:text-surface"
            >
              <span class="truncate">{{ option.label }}</span>
              @if (value() === option.value) {
                <svg
                  aria-hidden="true"
                  class="h-4 w-4 shrink-0 text-current"
                  viewBox="0 0 16 16"
                  fill="none"
                >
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
  private readonly overlayStack = inject(OverlayStackService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly field = inject(FieldComponent, { optional: true });
  private readonly triggerBtn = viewChild<ElementRef<HTMLButtonElement>>('triggerBtn');
  private readonly listbox = viewChild<Listbox<T>>('listbox');

  private readonly uid = ++nextSelectId;
  protected readonly listboxId = `doblepared-listbox-${this.uid}`;

  readonly id = input<string>('');
  readonly options = input.required<readonly SelectOption<T>[]>();
  readonly value = model<T | null>(null);
  readonly placeholder = input<string>('');
  readonly disabled = input(false);
  readonly invalid = input<boolean | undefined>(undefined);
  readonly ariaLabel = input<string>('');

  protected readonly open = signal(false);
  protected readonly panelWidth = signal<number>(240);

  private layerHandle: OverlayLayerHandle | null = null;
  private focusScheduled = false;

  protected readonly controlId = computed(
    () => this.id() || this.field?.controlId() || `doblepared-select-${this.uid}`,
  );
  protected readonly describedBy = computed(() => this.field?.describedBy() ?? null);
  protected readonly isInvalid = computed(() =>
    this.field ? this.field.hasError() : (this.invalid() ?? false),
  );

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
      : 'border-control focus:border-ink';

    return [
      'flex min-h-[2.75rem] w-full items-center justify-between gap-2 rounded-[var(--radius-ui)] border-2 bg-surface px-3 py-2 text-left text-body text-ink',
      'transition-[border-color,background-color] duration-[var(--motion-fast)] ease-[var(--motion-ease)]',
      'disabled:cursor-not-allowed disabled:bg-taken disabled:text-muted',
      borderClass,
    ].join(' ');
  });

  constructor() {
    effect(() => {
      const isOpen = this.open();
      if (isOpen && !this.layerHandle) {
        this.layerHandle = this.overlayStack.push({
          lockScroll: false,
          restoreFocusTo: this.triggerBtn()?.nativeElement ?? null,
          close: () => this.close(true),
        });
      } else if (!isOpen && this.layerHandle) {
        const handle = this.layerHandle;
        this.layerHandle = null;
        handle.pop(false);
      }
    });

    afterRenderEffect(() => {
      const isOpen = this.open();
      const lb = this.listbox();
      if (isOpen && lb && !this.focusScheduled) {
        this.focusScheduled = true;
        this.focusActiveOption(lb);
      } else if (!isOpen) {
        this.focusScheduled = false;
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
  }

  protected close(restoreFocus: boolean): void {
    if (!this.open()) {
      return;
    }
    const handle = this.layerHandle;
    this.layerHandle = null;
    this.open.set(false);
    if (handle) {
      handle.pop(restoreFocus);
    } else if (restoreFocus) {
      queueMicrotask(() => this.triggerBtn()?.nativeElement.focus());
    }
  }

  protected onListboxValueChange(values: T[]): void {
    if (values.length > 0) {
      this.value.set(values[0]);
    }
    // Single-select listbox toggles off when confirming the already-selected option:
    // keep the existing value and close cleanly in both cases.
    this.close(true);
  }

  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (this.disabled()) {
      return;
    }
    if (
      event.key === 'ArrowDown' ||
      event.key === 'ArrowUp' ||
      event.key === 'Enter' ||
      event.key === ' '
    ) {
      event.preventDefault();
      if (!this.open()) {
        this.openPanel();
      }
    }
  }

  protected onOverlayKeydown(event: KeyboardEvent): void {
    if (event.key === 'Tab') {
      this.close(false);
    }
  }

  private focusActiveOption(lb: Listbox<T>): void {
    const selectedIdx = this.options().findIndex((opt) => opt.value === this.value());
    if (selectedIdx >= 0) {
      lb.gotoIndex(selectedIdx);
    } else {
      lb.gotoFirst();
    }

    afterNextRender(
      () => {
        if (!this.open()) {
          return;
        }
        const focusTarget =
          lb.element.querySelector<HTMLElement>('[data-active="true"]') ??
          lb.element.querySelector<HTMLElement>('[tabindex="0"]') ??
          lb.element.querySelector<HTMLElement>('[role="option"]:not([aria-disabled="true"])');
        focusTarget?.focus();
      },
      { injector: this.injector },
    );
  }
}
