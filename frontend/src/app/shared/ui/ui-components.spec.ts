import { provideHttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import commonEn from '../../../../public/i18n/common/en.json';
import commonEs from '../../../../public/i18n/common/es.json';
import { LocaleService } from '../../core/i18n/locale.service';
import { DataTableColumn, DataTableComponent } from './data-table/data-table.component';
import { DialogComponent } from './dialog/dialog.component';
import { DrawerComponent } from './drawer/drawer.component';
import { EmptyStateComponent } from './empty-state/empty-state.component';
import { ErrorStateComponent } from './error-state/error-state.component';
import { FieldComponent } from './field/field.component';
import { InputDirective } from './input/input.directive';
import { PaginationComponent } from './pagination/pagination.component';
import { SelectComponent, SelectOption } from './select/select.component';
import { SkeletonComponent } from './skeleton/skeleton.component';
import { SlotButtonComponent } from './slot-button/slot-button.component';

@Injectable()
class CommonI18nLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    return of((lang === 'en' ? commonEn : commonEs) as unknown as Translation);
  }
}

@Component({
  imports: [DialogComponent, DrawerComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button #dlgTrigger data-testid="dlg-trigger" type="button" (click)="dialogOpen.set(true)">
      Open dialog
    </button>
    <app-dialog [(open)]="dialogOpen" title="Confirm cancellation" description="Refund details">
      <button data-testid="dlg-inner" type="button">Confirm</button>
    </app-dialog>

    <button #drwTrigger data-testid="drw-trigger" type="button" (click)="drawerOpen.set(true)">
      Open drawer
    </button>
    <app-drawer [(open)]="drawerOpen" title="Booking details">
      <button data-testid="drw-inner" type="button">Action</button>
    </app-drawer>
  `,
})
class OverlayHostComponent {
  readonly dialogOpen = signal(false);
  readonly drawerOpen = signal(false);
}

@Component({
  imports: [FieldComponent, InputDirective, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-field label="Email" [error]="error()" [required]="true">
      <input appInput data-testid="email-input" type="email" [value]="val()" (input)="onInput($event)" />
    </app-field>
    <app-field label="Sport">
      <app-select [options]="sports" [(value)]="sport" />
    </app-field>
  `,
})
class FieldHostComponent {
  readonly error = signal('Invalid email');
  readonly val = signal('');
  readonly sport = signal<string | null>('PADEL');
  readonly sports: readonly SelectOption<string>[] = [
    { value: 'PADEL', label: 'Pádel' },
    { value: 'FOOTBALL_5', label: 'Fútbol 5' },
  ];

  onInput(event: Event): void {
    this.val.set((event.target as HTMLInputElement).value);
  }
}

@Component({
  imports: [
    SlotButtonComponent,
    SkeletonComponent,
    EmptyStateComponent,
    ErrorStateComponent,
    DataTableComponent,
    PaginationComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-slot-button
      data-testid="slot-avail"
      timeLabel="18:00"
      [priceCents]="2400000"
      state="AVAILABLE"
      (selected)="selectedCount.set(selectedCount() + 1)"
    />
    <app-slot-button
      data-testid="slot-sel"
      timeLabel="19:30"
      [priceCents]="3200000"
      state="SELECTED"
    />
    <app-slot-button data-testid="slot-held" timeLabel="21:00" state="HELD" />
    <app-slot-button
      data-testid="slot-taken"
      timeLabel="22:30"
      state="TAKEN"
      [showAlertAction]="true"
      (alertRequested)="alertCount.set(alertCount() + 1)"
    />

    <app-skeleton data-testid="state-loading" variant="slot" [count]="2" />
    <app-empty-state data-testid="state-empty" title="No bookings" description="Try another day" />
    <app-error-state
      data-testid="state-error"
      title="Load failed"
      message="Network error"
      (retry)="retryCount.set(retryCount() + 1)"
    />
    <app-data-table [columns]="cols" [rows]="rows" caption="Sample table" />
    <app-pagination [page]="page()" [pageSize]="2" [totalItems]="5" (pageChange)="page.set($event)" />
  `,
})
class StatesAndSlotsHostComponent {
  readonly selectedCount = signal(0);
  readonly alertCount = signal(0);
  readonly retryCount = signal(0);
  readonly page = signal(0);
  readonly cols: readonly DataTableColumn<{ name: string }>[] = [
    { key: 'name', header: 'Name', accessor: (r) => r.name },
  ];
  readonly rows = [{ name: 'Ana' }, { name: 'Lucas' }];
}

describe('shared/ui design system components', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [OverlayHostComponent, FieldHostComponent, StatesAndSlotsHostComponent],
      providers: [
        provideHttpClient(),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: CommonI18nLoader,
        }),
      ],
    }).compileComponents();
  });

  it('Dialog opens as accessible modal, closes on Escape, and restores focus to trigger', async () => {
    const fixture = TestBed.createComponent(OverlayHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector('[data-testid="dlg-trigger"]') as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    await fixture.whenStable();

    const dialog = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog).not.toBeNull();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.getAttribute('aria-labelledby')).toBeTruthy();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('Drawer opens as accessible dialog, closes on Escape, and restores focus to trigger', async () => {
    const fixture = TestBed.createComponent(OverlayHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector('[data-testid="drw-trigger"]') as HTMLButtonElement;
    trigger.focus();
    trigger.click();
    await fixture.whenStable();

    const drawer = fixture.nativeElement.querySelector('[role="dialog"]') as HTMLElement;
    expect(drawer).not.toBeNull();
    expect(drawer.getAttribute('aria-modal')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('AC-07-02: Field ties label, error and aria-invalid to input, and switching language keeps typed value', async () => {
    const fixture = TestBed.createComponent(FieldHostComponent);
    await fixture.whenStable();

    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    const input = fixture.nativeElement.querySelector('[data-testid="email-input"]') as HTMLInputElement;
    const alert = fixture.nativeElement.querySelector('[role="alert"]') as HTMLElement;

    expect(label.getAttribute('for')).toBe(input.id);
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.getAttribute('aria-describedby')).toBe(alert.id);

    input.value = 'ana@club.ar';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();

    const locale = TestBed.inject(LocaleService);
    await locale.setLang('en', { persist: false, syncProfile: false });
    await fixture.whenStable();

    expect(fixture.componentInstance.val()).toBe('ana@club.ar');
    expect(input.value).toBe('ana@club.ar');

    const combobox = fixture.nativeElement.querySelector('button[role="combobox"]') as HTMLButtonElement;
    expect(combobox).not.toBeNull();
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    combobox.focus();
    combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await fixture.whenStable();
    expect(combobox.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(combobox);
  });

  it('AC-07-08: renders SlotButton states (buttons only when available/selected) and loading/empty/error/table states', async () => {
    const fixture = TestBed.createComponent(StatesAndSlotsHostComponent);
    await fixture.whenStable();

    const availBtn = fixture.nativeElement.querySelector('[data-testid="slot-avail"] button') as HTMLButtonElement;
    expect(availBtn).not.toBeNull();
    expect(availBtn.getAttribute('aria-pressed')).toBe('false');
    availBtn.click();
    expect(fixture.componentInstance.selectedCount()).toBe(1);

    const selBtn = fixture.nativeElement.querySelector('[data-testid="slot-sel"] button') as HTMLButtonElement;
    expect(selBtn.getAttribute('aria-pressed')).toBe('true');
    expect(selBtn.className).toContain('bg-ball');

    const heldHost = fixture.nativeElement.querySelector('[data-testid="slot-held"]') as HTMLElement;
    expect(heldHost.querySelector('button')).toBeNull();
    expect(heldHost.textContent).toContain('Reservándose');

    const takenHost = fixture.nativeElement.querySelector('[data-testid="slot-taken"]') as HTMLElement;
    expect(takenHost.textContent).toContain('Ocupado');
    const notifyBtn = takenHost.querySelector('button') as HTMLButtonElement;
    expect(notifyBtn.textContent?.trim()).toBe('Avisame');
    notifyBtn.click();
    expect(fixture.componentInstance.alertCount()).toBe(1);

    // Four states coverage: loading, empty, error with retry, success data table + pagination
    expect(
      fixture.nativeElement.querySelector('[data-testid="state-loading"] [aria-busy="true"]'),
    ).not.toBeNull();
    expect(fixture.nativeElement.querySelector('[data-testid="state-empty"]')?.textContent).toContain(
      'No bookings',
    );
    const retryBtn = fixture.nativeElement.querySelector(
      '[data-testid="state-error"] button',
    ) as HTMLButtonElement;
    retryBtn.click();
    expect(fixture.componentInstance.retryCount()).toBe(1);

    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    const nextBtn = fixture.nativeElement.querySelectorAll('app-pagination button')[1] as HTMLButtonElement;
    nextBtn.click();
    expect(fixture.componentInstance.page()).toBe(1);
  });
});
