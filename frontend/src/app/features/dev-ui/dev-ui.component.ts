import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { TranslocoPipe, TranslocoService, translateSignal } from '@jsverse/transloco';
import { BookingStatus } from '../../api/models/booking-status';
import { LocaleService } from '../../core/i18n/locale.service';
import { ClubTimePipe } from '../../core/pipes/club-time.pipe';
import { MoneyPipe } from '../../core/pipes/money.pipe';
import { ToastService } from '../../core/ui/toast.service';
import { ButtonComponent } from '../../shared/ui/button/button.component';
import { CheckboxComponent } from '../../shared/ui/checkbox/checkbox.component';
import {
  DataTableColumn,
  DataTableComponent,
  TableCellDirective,
} from '../../shared/ui/data-table/data-table.component';
import { DateStripComponent, DateStripDay } from '../../shared/ui/date-strip/date-strip.component';
import { DialogComponent } from '../../shared/ui/dialog/dialog.component';
import { DrawerComponent } from '../../shared/ui/drawer/drawer.component';
import { EmptyStateComponent } from '../../shared/ui/empty-state/empty-state.component';
import { ErrorStateComponent } from '../../shared/ui/error-state/error-state.component';
import { FieldComponent } from '../../shared/ui/field/field.component';
import { InputDirective } from '../../shared/ui/input/input.directive';
import { PaginationComponent } from '../../shared/ui/pagination/pagination.component';
import { SelectComponent, SelectOption } from '../../shared/ui/select/select.component';
import { SkeletonComponent } from '../../shared/ui/skeleton/skeleton.component';
import {
  SlotButtonComponent,
  SlotButtonState,
} from '../../shared/ui/slot-button/slot-button.component';
import { StatusTagComponent } from '../../shared/ui/status-tag/status-tag.component';

interface ColorSwatch {
  readonly name: string;
  readonly token: string;
  readonly hex: string;
  readonly contrast?: string;
  readonly contrastKey?: string;
  readonly darkText: boolean;
}

interface SampleSlot {
  readonly id: string;
  readonly time: string;
  readonly courtKey: string;
  readonly priceCents: number;
  readonly baseState: Exclude<SlotButtonState, 'SELECTED'>;
  readonly showAlert?: boolean;
}

interface SampleBookingRow {
  readonly reference: string;
  readonly time: string;
  readonly courtKey: string;
  readonly player: string;
  readonly depositCents: number;
  readonly status: BookingStatus;
}

@Component({
  selector: 'app-dev-ui',
  imports: [
    TranslocoPipe,
    MoneyPipe,
    ClubTimePipe,
    ButtonComponent,
    FieldComponent,
    InputDirective,
    SelectComponent,
    CheckboxComponent,
    DateStripComponent,
    SlotButtonComponent,
    StatusTagComponent,
    DialogComponent,
    DrawerComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    DataTableComponent,
    TableCellDirective,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="court-container py-8 sm:py-12">
      <header class="border-b border-line pb-6">
        <p class="text-small font-semibold tracking-wider text-court uppercase">
          {{ 'dev-ui.eyebrow' | transloco }}
        </p>
        <h1 class="mt-2 text-display text-ink">
          {{ 'dev-ui.heading' | transloco }}
        </h1>
        <p class="mt-2 max-w-2xl text-body text-muted">
          {{ 'dev-ui.subtitle' | transloco }}
        </p>
      </header>

      <!-- 01. Tokens & Typography -->
      <section class="border-b border-line py-8" aria-labelledby="sec-tokens">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">01</span>
          <h2 id="sec-tokens" class="text-title text-ink">
            {{ 'dev-ui.sections.tokens' | transloco }}
          </h2>
        </div>

        <p class="mt-4 text-small font-semibold text-muted">
          {{ 'dev-ui.tokens.colors' | transloco }}
        </p>
        <div class="mt-2 grid grid-cols-2 border-t border-l border-line sm:grid-cols-4 lg:grid-cols-7">
          @for (swatch of swatches; track swatch.name) {
            <div class="border-r border-b border-line bg-surface">
              <div
                class="flex h-14 items-end justify-between p-2"
                [style.background-color]="'var(' + swatch.token + ')'"
              >
                <span
                  class="text-small font-semibold tabular-nums"
                  [class.text-ink]="swatch.darkText"
                  [class.text-surface]="!swatch.darkText"
                >
                  @if (swatch.contrastKey) {
                    {{ swatch.contrastKey | transloco }}
                  } @else {
                    {{ swatch.contrast }}
                  }
                </span>
              </div>
              <div class="p-2">
                <p class="text-small font-semibold text-ink">{{ swatch.name }}</p>
                <p class="text-small tabular-nums text-muted">{{ swatch.hex }}</p>
              </div>
            </div>
          }
        </div>

        <p class="mt-6 text-small font-semibold text-muted">
          {{ 'dev-ui.tokens.type' | transloco }}
        </p>
        <div class="mt-2 divide-y divide-line border border-line bg-surface">
          <div class="grid gap-2 px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-baseline">
            <span class="text-small tabular-nums text-muted">text-display · 32/36 · 700</span>
            <p class="text-display text-ink">{{ 'dev-ui.tokens.displaySample' | transloco }}</p>
          </div>
          <div class="grid gap-2 px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-baseline">
            <span class="text-small tabular-nums text-muted">text-title · 20/26 · 650</span>
            <p class="text-title text-ink">{{ 'dev-ui.tokens.titleSample' | transloco }}</p>
          </div>
          <div class="grid gap-2 px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-baseline">
            <span class="text-small tabular-nums text-muted">text-slot · 18/22 · w88</span>
            <p class="text-slot text-ink">{{ 'dev-ui.tokens.slotSample' | transloco }}</p>
          </div>
          <div class="grid gap-2 px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-baseline">
            <span class="text-small tabular-nums text-muted">text-body · 16/24 · 400</span>
            <p class="text-body text-ink">{{ 'dev-ui.tokens.bodySample' | transloco }}</p>
          </div>
          <div class="grid gap-2 px-4 py-3 sm:grid-cols-[180px_1fr] sm:items-baseline">
            <span class="text-small tabular-nums text-muted">text-small · 14/20 · 450</span>
            <p class="text-small text-muted">{{ 'dev-ui.tokens.smallSample' | transloco }}</p>
          </div>
        </div>
      </section>

      <!-- 02. Buttons -->
      <section class="border-b border-line py-8" aria-labelledby="sec-buttons">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">02</span>
          <h2 id="sec-buttons" class="text-title text-ink">
            {{ 'dev-ui.sections.buttons' | transloco }}
          </h2>
        </div>

        <div class="mt-4 flex flex-wrap items-center gap-3 border border-line bg-surface p-4">
          <app-button variant="primary" [busy]="demoBusy()">
            {{ (demoBusy() ? 'dev-ui.buttons.busy' : 'dev-ui.buttons.primary') | transloco }}
          </app-button>
          <app-button variant="secondary">
            {{ 'dev-ui.buttons.secondary' | transloco }}
          </app-button>
          <app-button variant="quiet">
            {{ 'dev-ui.buttons.quiet' | transloco }}
          </app-button>
          <app-button variant="danger">
            {{ 'dev-ui.buttons.danger' | transloco }}
          </app-button>
          <app-button variant="primary" [disabled]="true">
            {{ 'dev-ui.buttons.disabled' | transloco }}
          </app-button>
          <app-button variant="secondary" size="sm" (click)="demoBusy.set(!demoBusy())">
            {{ 'dev-ui.buttons.toggleBusy' | transloco }}
          </app-button>
        </div>
      </section>

      <!-- 03. Form Fields -->
      <section class="border-b border-line py-8" aria-labelledby="sec-fields">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">03</span>
          <h2 id="sec-fields" class="text-title text-ink">
            {{ 'dev-ui.sections.fields' | transloco }}
          </h2>
        </div>

        <div class="mt-4 grid gap-6 border border-line bg-surface p-4 sm:grid-cols-2 sm:p-6">
          <app-field
            [label]="'dev-ui.fields.nameLabel' | transloco"
            [help]="'dev-ui.fields.nameHelp' | transloco"
            [required]="true"
          >
            <input
              appInput
              type="text"
              [value]="nameValue()"
              (input)="onNameInput($event)"
              [placeholder]="'dev-ui.fields.namePlaceholder' | transloco"
            />
          </app-field>

          <app-field
            [label]="'dev-ui.fields.emailLabel' | transloco"
            [error]="'dev-ui.fields.emailError' | transloco"
            [required]="true"
          >
            <input
              appInput
              type="email"
              [value]="emailValue()"
              (input)="onEmailInput($event)"
              [placeholder]="'dev-ui.fields.emailPlaceholder' | transloco"
            />
          </app-field>

          <app-field
            [label]="'dev-ui.fields.sportLabel' | transloco"
            [help]="'dev-ui.fields.sportHelp' | transloco"
          >
            <app-select
              [options]="sportOptions()"
              [(value)]="selectedSport"
            />
          </app-field>

          <div class="flex items-center">
            <app-checkbox
              [(checked)]="acceptedPolicy"
              [label]="'dev-ui.fields.termsLabel' | transloco"
              [help]="'dev-ui.fields.termsHelp' | transloco"
            />
          </div>
        </div>
      </section>

      <!-- 04. Date Strip & Slot Buttons -->
      <section class="border-b border-line py-8" aria-labelledby="sec-slots">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">04</span>
          <h2 id="sec-slots" class="text-title text-ink">
            {{ 'dev-ui.sections.slots' | transloco }}
          </h2>
        </div>

        <div class="mt-4 space-y-4">
          <app-date-strip [days]="sampleDays()" [(selectedDate)]="selectedDate" />

          <div class="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            @for (slot of sampleSlots; track slot.id) {
              <app-slot-button
                [timeLabel]="slot.time"
                [priceCents]="slot.priceCents"
                [courtLabel]="slot.courtKey | transloco"
                [state]="slotState(slot)"
                [showAlertAction]="slot.showAlert ?? false"
                (selected)="toggleSlot(slot.id)"
                (alertRequested)="requestAlert(slot)"
              />
            }
          </div>

          <p class="text-small text-muted" aria-live="polite">
            @if (activeSlot(); as current) {
              {{
                'dev-ui.slots.selectedHint'
                  | transloco: { time: current.time, court: (current.courtKey | transloco) }
              }}
            } @else {
              {{ 'dev-ui.slots.noneSelected' | transloco }}
            }
          </p>
        </div>
      </section>

      <!-- 05. Status Tags & Pipes -->
      <section class="border-b border-line py-8" aria-labelledby="sec-status">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">05</span>
          <h2 id="sec-status" class="text-title text-ink">
            {{ 'dev-ui.sections.status' | transloco }}
          </h2>
        </div>

        <div class="mt-4 space-y-6 border border-line bg-surface p-4 sm:p-6">
          <div class="flex flex-wrap gap-2">
            @for (status of bookingStatuses; track status) {
              <app-status-tag [bookingStatus]="status" />
            }
          </div>

          <div class="grid gap-6 border-t border-line pt-4 sm:grid-cols-2">
            <div class="min-w-0">
              <p class="text-small font-semibold break-words text-muted">
                {{ 'dev-ui.status.moneyLabel' | transloco }}
              </p>
              <dl class="mt-2 divide-y divide-line border border-line">
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.moneyShort' | transloco }}</dt>
                  <dd class="text-slot text-ink">{{ 960000 | money }}</dd>
                </div>
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.moneyCurrency' | transloco }}</dt>
                  <dd class="text-slot text-ink">{{ 960000 | money: 'currency' }}</dd>
                </div>
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.moneyCents' | transloco }}</dt>
                  <dd class="text-slot text-ink">{{ 3200050 | money }}</dd>
                </div>
              </dl>
            </div>

            <div class="min-w-0">
              <p class="text-small font-semibold break-words text-muted">
                {{ 'dev-ui.status.timeLabel' | transloco }}
              </p>
              <dl class="mt-2 divide-y divide-line border border-line">
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.timeDateTime' | transloco }}</dt>
                  <dd class="text-small font-semibold tabular-nums text-ink">
                    {{ sampleInstant | clubTime: clubTimeZone : 'datetime' }}
                  </dd>
                </div>
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.timeOnly' | transloco }}</dt>
                  <dd class="text-slot text-ink">
                    {{ sampleInstant | clubTime: clubTimeZone : 'time' }}
                  </dd>
                </div>
                <div class="flex flex-wrap items-baseline justify-between gap-2 px-3 py-2">
                  <dt class="text-small text-muted">{{ 'dev-ui.status.timeShort' | transloco }}</dt>
                  <dd class="text-small font-semibold tabular-nums text-ink">
                    {{ sampleInstant | clubTime: clubTimeZone : 'shortDate' }}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      </section>

      <!-- 06. Dialog, Drawer & Toasts -->
      <section class="border-b border-line py-8" aria-labelledby="sec-overlays">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">06</span>
          <h2 id="sec-overlays" class="text-title text-ink">
            {{ 'dev-ui.sections.overlays' | transloco }}
          </h2>
        </div>

        <div class="mt-4 flex flex-wrap gap-3 border border-line bg-surface p-4">
          <app-button variant="primary" (click)="dialogOpen.set(true)">
            {{ 'dev-ui.overlays.openDialog' | transloco }}
          </app-button>
          <app-button variant="secondary" (click)="drawerOpen.set(true)">
            {{ 'dev-ui.overlays.openDrawer' | transloco }}
          </app-button>
          <app-button variant="secondary" (click)="showToast('success')">
            {{ 'dev-ui.overlays.toastSuccess' | transloco }}
          </app-button>
          <app-button variant="secondary" (click)="showToast('error')">
            {{ 'dev-ui.overlays.toastError' | transloco }}
          </app-button>
          <app-button variant="quiet" (click)="showToast('info')">
            {{ 'dev-ui.overlays.toastInfo' | transloco }}
          </app-button>
        </div>

        <app-dialog
          [(open)]="dialogOpen"
          [title]="'dev-ui.overlays.dialogTitle' | transloco"
          [description]="'dev-ui.overlays.dialogDescription' | transloco"
        >
          <p class="text-body text-ink">
            {{ 'dev-ui.overlays.dialogBody' | transloco }}
          </p>

          <ng-container dialog-footer>
            <app-button variant="quiet" (click)="dialogOpen.set(false)">
              {{ 'ui.cancel' | transloco }}
            </app-button>
            <app-button variant="danger" (click)="confirmDialog()">
              {{ 'dev-ui.overlays.dialogConfirm' | transloco }}
            </app-button>
          </ng-container>
        </app-dialog>

        <app-drawer
          [(open)]="drawerOpen"
          [title]="'dev-ui.overlays.drawerTitle' | transloco"
        >
          <div class="space-y-4">
            <div class="flex items-center justify-between border-b border-line pb-3">
              <span class="text-slot text-ink">19:30 – 21:00</span>
              <app-status-tag bookingStatus="CONFIRMED" />
            </div>

            <dl class="divide-y divide-line border border-line">
              <div class="px-3 py-2.5">
                <dt class="text-small text-muted">{{ 'dev-ui.table.colCourt' | transloco }}</dt>
                <dd class="text-body font-semibold text-ink">
                  {{ 'dev-ui.overlays.drawerCourt' | transloco }}
                </dd>
              </div>
              <div class="px-3 py-2.5">
                <dt class="text-small text-muted">{{ 'dev-ui.table.colPlayer' | transloco }}</dt>
                <dd class="text-body text-ink">
                  {{ 'dev-ui.overlays.drawerCustomer' | transloco }}
                </dd>
              </div>
              <div class="px-3 py-2.5">
                <dt class="text-small text-muted">{{ 'dev-ui.overlays.drawerBalance' | transloco }}</dt>
                <dd class="text-slot text-ink">{{ 2240000 | money }}</dd>
              </div>
            </dl>

            <p class="text-small text-muted">
              {{ 'dev-ui.overlays.drawerNotes' | transloco }}
            </p>
          </div>

          <ng-container drawer-footer>
            <app-button variant="quiet" (click)="drawerOpen.set(false)">
              {{ 'ui.cancel' | transloco }}
            </app-button>
            <app-button variant="primary" (click)="drawerAction()">
              {{ 'dev-ui.overlays.drawerAction' | transloco }}
            </app-button>
          </ng-container>
        </app-drawer>
      </section>

      <!-- 07. Loading, Empty & Error States -->
      <section class="border-b border-line py-8" aria-labelledby="sec-states">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">07</span>
          <h2 id="sec-states" class="text-title text-ink">
            {{ 'dev-ui.sections.states' | transloco }}
          </h2>
        </div>

        <div class="mt-4 space-y-6">
          <div class="space-y-2">
            <p class="text-small font-semibold text-muted">
              {{ 'dev-ui.states.loadingHeading' | transloco }}
            </p>
            <app-skeleton variant="slot" [count]="4" />
          </div>

          <div class="grid gap-4 lg:grid-cols-2">
            <app-empty-state
              [title]="'dev-ui.states.emptyTitle' | transloco"
              [description]="'dev-ui.states.emptyDescription' | transloco"
            >
              <app-button variant="secondary">
                {{ 'dev-ui.states.emptyAction' | transloco }}
              </app-button>
            </app-empty-state>

            <div class="space-y-2">
              <app-error-state
                [title]="'dev-ui.states.errorTitle' | transloco"
                [message]="'dev-ui.states.errorMessage' | transloco"
                (retry)="retryCount.set(retryCount() + 1)"
              />
              @if (retryCount() > 0) {
                <p class="text-small tabular-nums text-muted" aria-live="polite">
                  {{ 'dev-ui.states.retryCount' | transloco: { count: retryCount() } }}
                </p>
              }
            </div>
          </div>
        </div>
      </section>

      <!-- 08. Data Table & Pagination -->
      <section class="py-8" aria-labelledby="sec-table">
        <div class="flex items-baseline gap-3">
          <span class="text-slot text-muted">08</span>
          <h2 id="sec-table" class="text-title text-ink">
            {{ 'dev-ui.sections.table' | transloco }}
          </h2>
        </div>

        <div class="mt-4">
          <app-data-table
            [columns]="tableColumns()"
            [rows]="pagedRows()"
            [caption]="'dev-ui.table.caption' | transloco"
            [trackByFn]="trackBooking"
            [emptyTitle]="'dev-ui.table.emptyFilter' | transloco"
          >
            <ng-template appTableCell="time" let-row>
              <span class="text-slot text-ink">{{ row.time }}</span>
            </ng-template>
            <ng-template appTableCell="court" let-row>
              {{ row.courtKey | transloco }}
            </ng-template>
            <ng-template appTableCell="deposit" let-row>
              <span class="font-semibold tabular-nums">{{ row.depositCents | money }}</span>
            </ng-template>
            <ng-template appTableCell="status" let-row>
              <app-status-tag [bookingStatus]="row.status" />
            </ng-template>
          </app-data-table>

          <app-pagination
            [page]="tablePage()"
            [pageSize]="pageSize"
            [totalItems]="allRows.length"
            (pageChange)="tablePage.set($event)"
          />
        </div>
      </section>
    </div>
  `,
})
export class DevUiComponent {
  private readonly transloco = inject(TranslocoService);
  private readonly locale = inject(LocaleService);
  private readonly toast = inject(ToastService);

  protected readonly clubTimeZone = 'America/Argentina/Cordoba';
  protected readonly sampleInstant = '2027-01-10T22:30:00Z';

  protected readonly swatches: readonly ColorSwatch[] = [
    { name: 'bg', token: '--color-bg', hex: '#F4F6F5', contrastKey: 'dev-ui.tokens.swatchPage', darkText: true },
    { name: 'surface', token: '--color-surface', hex: '#FFFFFF', contrastKey: 'dev-ui.tokens.swatchPanel', darkText: true },
    { name: 'ink', token: '--color-ink', hex: '#12211D', contrast: '15.3', darkText: false },
    { name: 'muted', token: '--color-muted', hex: '#50625C', contrast: '6.0', darkText: false },
    { name: 'line', token: '--color-line', hex: '#CFD9D5', contrastKey: 'dev-ui.tokens.swatchGrid', darkText: true },
    { name: 'control', token: '--color-control', hex: '#7C8D87', contrast: '3.5', darkText: true },
    { name: 'court', token: '--color-court', hex: '#0A5FA8', contrast: '6.5', darkText: false },
    {
      name: 'court-strong',
      token: '--color-court-strong',
      hex: '#074579',
      contrast: '9.8',
      darkText: false,
    },
    { name: 'ball', token: '--color-ball', hex: '#D9F045', contrast: '13.1', darkText: true },
    { name: 'turf', token: '--color-turf', hex: '#1C7048', contrast: '6.1', darkText: false },
    { name: 'held', token: '--color-held', hex: '#FFF1D6', contrast: '5.8', darkText: true },
    { name: 'warn', token: '--color-warn', hex: '#855300', contrast: '5.8', darkText: false },
    { name: 'danger', token: '--color-danger', hex: '#B3261E', contrast: '6.5', darkText: false },
    { name: 'taken', token: '--color-taken', hex: '#E6EBE9', contrast: '5.4', darkText: true },
  ];

  protected readonly bookingStatuses: readonly BookingStatus[] = [
    'CONFIRMED',
    'PENDING_PAYMENT',
    'COMPLETED',
    'NO_SHOW',
    'CANCELLED',
    'EXPIRED',
  ];

  protected readonly demoBusy = signal(false);
  protected readonly nameValue = signal('');
  protected readonly emailValue = signal('ana@');
  protected readonly selectedSport = signal<string | null>('PADEL');
  protected readonly acceptedPolicy = signal(true);

  protected readonly selectedDate = signal('2027-01-10');
  protected readonly selectedSlotId = signal<string | null>('slot-1930');
  protected readonly dialogOpen = signal(false);
  protected readonly drawerOpen = signal(false);
  protected readonly retryCount = signal(0);

  protected readonly pageSize = 4;
  protected readonly tablePage = signal(0);

  private readonly sportPadelLabel = translateSignal('fields.sportPadel', {}, 'dev-ui');
  private readonly sportFootball5Label = translateSignal('fields.sportFootball5', {}, 'dev-ui');
  private readonly sportTennisLabel = translateSignal('fields.sportTennis', {}, 'dev-ui');

  private readonly colTimeHeader = translateSignal('table.colTime', {}, 'dev-ui');
  private readonly colCourtHeader = translateSignal('table.colCourt', {}, 'dev-ui');
  private readonly colPlayerHeader = translateSignal('table.colPlayer', {}, 'dev-ui');
  private readonly colDepositHeader = translateSignal('table.colDeposit', {}, 'dev-ui');
  private readonly colStatusHeader = translateSignal('table.colStatus', {}, 'dev-ui');

  protected readonly sportOptions = computed<readonly SelectOption<string>[]>(() => [
    { value: 'PADEL', label: this.sportPadelLabel() },
    { value: 'FOOTBALL_5', label: this.sportFootball5Label() },
    { value: 'TENNIS', label: this.sportTennisLabel() },
  ]);

  protected readonly sampleDays = computed<readonly DateStripDay[]>(() => {
    const lang = this.locale.lang();
    const localeTag = lang === 'en' ? 'en-US' : 'es-AR';
    const base = new Date('2027-01-10T15:00:00Z');
    const weekdayFmt = new Intl.DateTimeFormat(localeTag, {
      weekday: 'short',
      timeZone: this.clubTimeZone,
    });
    const monthFmt = new Intl.DateTimeFormat(localeTag, {
      month: 'short',
      timeZone: this.clubTimeZone,
    });

    return Array.from({ length: 9 }, (_, offset) => {
      const date = new Date(base.getTime() + offset * 86_400_000);
      const iso = date.toISOString().slice(0, 10);
      return {
        date: iso,
        weekdayLabel: weekdayFmt.format(date).replace(/\.$/, ''),
        dayNumber: String(10 + offset),
        monthLabel: monthFmt.format(date).replace(/\.$/, ''),
        isToday: offset === 0,
        isTomorrow: offset === 1,
        outsideWindow: offset >= 7,
      };
    });
  });

  protected readonly sampleSlots: readonly SampleSlot[] = [
    {
      id: 'slot-1800',
      time: '18:00',
      courtKey: 'dev-ui.slots.court1',
      priceCents: 2400000,
      baseState: 'AVAILABLE',
    },
    {
      id: 'slot-1930',
      time: '19:30',
      courtKey: 'dev-ui.slots.court1',
      priceCents: 3200000,
      baseState: 'AVAILABLE',
    },
    {
      id: 'slot-2100',
      time: '21:00',
      courtKey: 'dev-ui.slots.court2',
      priceCents: 3200000,
      baseState: 'HELD',
    },
    {
      id: 'slot-2230',
      time: '22:30',
      courtKey: 'dev-ui.slots.court2',
      priceCents: 3200000,
      baseState: 'TAKEN',
      showAlert: false,
    },
    {
      id: 'slot-2000',
      time: '20:00',
      courtKey: 'dev-ui.slots.court3',
      priceCents: 4500000,
      baseState: 'TAKEN',
      showAlert: true,
    },
    {
      id: 'slot-2130',
      time: '21:30',
      courtKey: 'dev-ui.slots.court3',
      priceCents: 4500000,
      baseState: 'AVAILABLE',
    },
  ];

  protected readonly allRows: readonly SampleBookingRow[] = [
    {
      reference: 'K7M2QX9P',
      time: '18:00',
      courtKey: 'dev-ui.slots.court1',
      player: 'Ana Pérez',
      depositCents: 720000,
      status: 'CONFIRMED',
    },
    {
      reference: 'M4N8RT2V',
      time: '19:30',
      courtKey: 'dev-ui.slots.court1',
      player: 'Lucas Gómez',
      depositCents: 960000,
      status: 'PENDING_PAYMENT',
    },
    {
      reference: 'P9W3HK6D',
      time: '20:00',
      courtKey: 'dev-ui.slots.court3',
      player: 'Martín Ruiz',
      depositCents: 1350000,
      status: 'COMPLETED',
    },
    {
      reference: 'Q2B5YF8L',
      time: '21:00',
      courtKey: 'dev-ui.slots.court2',
      player: 'Sofía Díaz',
      depositCents: 960000,
      status: 'CANCELLED',
    },
    {
      reference: 'R6C9ZN4S',
      time: '21:30',
      courtKey: 'dev-ui.slots.court3',
      player: 'Diego Torres',
      depositCents: 1350000,
      status: 'NO_SHOW',
    },
    {
      reference: 'T8J4VP7X',
      time: '22:30',
      courtKey: 'dev-ui.slots.court2',
      player: 'Valentina Sosa',
      depositCents: 960000,
      status: 'EXPIRED',
    },
    {
      reference: 'W3K7LM5N',
      time: '16:30',
      courtKey: 'dev-ui.slots.court1',
      player: 'Camila Vera',
      depositCents: 720000,
      status: 'CONFIRMED',
    },
    {
      reference: 'X5P2QR8T',
      time: '17:00',
      courtKey: 'dev-ui.slots.court3',
      player: 'Nicolás Paz',
      depositCents: 1080000,
      status: 'CONFIRMED',
    },
  ];

  protected readonly tableColumns = computed<readonly DataTableColumn<SampleBookingRow>[]>(() => [
    { key: 'time', header: this.colTimeHeader(), numeric: true },
    { key: 'court', header: this.colCourtHeader() },
    {
      key: 'player',
      header: this.colPlayerHeader(),
      accessor: (row) => row.player,
    },
    {
      key: 'deposit',
      header: this.colDepositHeader(),
      align: 'right',
      numeric: true,
    },
    { key: 'status', header: this.colStatusHeader() },
  ]);

  protected readonly pagedRows = computed(() => {
    const start = this.tablePage() * this.pageSize;
    return this.allRows.slice(start, start + this.pageSize);
  });

  protected readonly activeSlot = computed(
    () => this.sampleSlots.find((s) => s.id === this.selectedSlotId()) ?? null,
  );

  protected readonly trackBooking = (_index: number, row: SampleBookingRow) => row.reference;

  protected slotState(slot: SampleSlot): SlotButtonState {
    if (slot.baseState === 'AVAILABLE' && this.selectedSlotId() === slot.id) {
      return 'SELECTED';
    }
    return slot.baseState;
  }

  protected toggleSlot(id: string): void {
    this.selectedSlotId.set(this.selectedSlotId() === id ? null : id);
  }

  protected requestAlert(slot: SampleSlot): void {
    const court = this.transloco.translate(slot.courtKey);
    const msg = this.transloco.translate('dev-ui.slots.alertRequested', {
      time: slot.time,
      court,
    });
    this.toast.info(msg);
  }

  protected onNameInput(event: Event): void {
    this.nameValue.set((event.target as HTMLInputElement).value);
  }

  protected onEmailInput(event: Event): void {
    this.emailValue.set((event.target as HTMLInputElement).value);
  }

  protected showToast(tone: 'success' | 'error' | 'info'): void {
    const key =
      tone === 'success'
        ? 'dev-ui.overlays.toastSuccessMsg'
        : tone === 'error'
          ? 'dev-ui.overlays.toastErrorMsg'
          : 'dev-ui.overlays.toastInfoMsg';
    const message = this.transloco.translate(key);
    this.toast.show({ tone, message });
  }

  protected confirmDialog(): void {
    this.dialogOpen.set(false);
    this.showToast('success');
  }

  protected drawerAction(): void {
    this.drawerOpen.set(false);
    this.showToast('info');
  }
}
