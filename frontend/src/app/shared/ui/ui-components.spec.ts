import { provideHttpClient } from '@angular/common/http';
import { ChangeDetectionStrategy, Component, Injectable, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, FormField, required } from '@angular/forms/signals';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import commonEn from '../../../../public/i18n/common/en.json';
import commonEs from '../../../../public/i18n/common/es.json';
import { LocaleService } from '../../core/i18n/locale.service';
import { BookingBarComponent } from './booking-bar/booking-bar.component';
import { ClubHeroComponent } from './club-hero/club-hero.component';
import { CourtPlanComponent } from './court-plan/court-plan.component';
import { DataTableColumn, DataTableComponent } from './data-table/data-table.component';
import { DialogComponent } from './dialog/dialog.component';
import { DrawerComponent } from './drawer/drawer.component';
import { EmptyStateComponent } from './empty-state/empty-state.component';
import { ErrorStateComponent } from './error-state/error-state.component';
import { FieldComponent } from './field/field.component';
import { InputDirective } from './input/input.directive';
import { LanguageToggleComponent } from './language-toggle/language-toggle.component';
import { PageHeroComponent } from './page-hero/page-hero.component';
import { PaginationComponent } from './pagination/pagination.component';
import { SelectComponent, SelectOption } from './select/select.component';
import { SkeletonComponent } from './skeleton/skeleton.component';
import { SlotButtonComponent } from './slot-button/slot-button.component';
import { SportTabsComponent } from './sport-tabs/sport-tabs.component';
import { Sport } from '../../api/models/sport';

@Injectable()
class CommonI18nLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    return of((lang === 'en' ? commonEn : commonEs) as unknown as Translation);
  }
}

@Component({
  imports: [DialogComponent, DrawerComponent, SelectComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <button data-testid="dlg-trigger" type="button" (click)="dialogOpen.set(true)">
      Open dialog
    </button>
    <app-dialog [(open)]="dialogOpen" title="Confirm cancellation" description="Refund details">
      <app-select [options]="sports" [(value)]="sport" ariaLabel="Sport inside dialog" />
      <button data-testid="dlg-inner" type="button">Confirm</button>
    </app-dialog>

    <button data-testid="drw-trigger" type="button" (click)="drawerOpen.set(true)">
      Open drawer
    </button>
    <app-drawer [(open)]="drawerOpen" title="Booking details">
      <button
        data-testid="open-nested-dlg"
        type="button"
        (click)="nestedDialogOpen.set(true)"
      >
        Cancel booking
      </button>
    </app-drawer>

    <app-dialog [(open)]="nestedDialogOpen" title="Confirm nested cancellation">
      <button data-testid="nested-confirm" type="button">Confirm nested</button>
    </app-dialog>
  `,
})
class OverlayHostComponent {
  readonly dialogOpen = signal(false);
  readonly drawerOpen = signal(false);
  readonly nestedDialogOpen = signal(false);
  readonly sport = signal<string | null>('PADEL');
  readonly sports: readonly SelectOption<string>[] = [
    { value: 'PADEL', label: 'Pádel' },
    { value: 'FOOTBALL_5', label: 'Fútbol 5' },
  ];
}

@Component({
  imports: [FieldComponent, InputDirective, SelectComponent, LanguageToggleComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-language-toggle />
    <app-field label="Email" [error]="error()" [required]="true">
      <input
        appInput
        data-testid="email-input"
        type="email"
        [value]="val()"
        (input)="onInput($event)"
      />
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
    { value: 'TENNIS', label: 'Tenis' },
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
      courtLabel="Cancha 1"
      [priceCents]="2400000"
      state="AVAILABLE"
      (selected)="selectedCount.set(selectedCount() + 1)"
    />
    <app-slot-button
      data-testid="slot-sel"
      timeLabel="19:30"
      courtLabel="Cancha 2"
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
    <app-empty-state data-testid="state-empty-h3" [headingLevel]="3" title="Nested empty" />
    <app-error-state
      data-testid="state-error"
      title="Load failed"
      message="Network error"
      (retry)="retryCount.set(retryCount() + 1)"
    />
    <app-error-state data-testid="state-error-h3" [headingLevel]="3" title="Nested error" />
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

@Component({
  imports: [
    SportTabsComponent,
    BookingBarComponent,
    ClubHeroComponent,
    PageHeroComponent,
    CourtPlanComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-hero title="¿Dónde jugás?" />
    <app-club-hero [name]="clubName()" subtitle="Av. 24 de Septiembre 1500" [sport]="sport()" [headingLevel]="2" />
    <app-sport-tabs [sports]="sports" [showAll]="true" [(selected)]="tabSport" />
    <app-court-plan sport="PADEL" />
    <app-court-plan sport="TENNIS" [monochrome]="true" />
    <app-booking-bar
      summary="Cancha 1, domingo 10, 19:30"
      detail="Seña $ 9.600"
      actionLabel="Reservar"
      (action)="booked.set(booked() + 1)"
    />
  `,
})
class BlueCourtHostComponent {
  readonly clubName = signal('Club Demo');
  readonly sport = signal<Sport>('PADEL');
  readonly tabSport = signal<Sport | null>(null);
  readonly sports: readonly Sport[] = ['PADEL', 'FOOTBALL_5', 'TENNIS'];
  readonly booked = signal(0);
}

describe('shared/ui design system components', () => {
  beforeEach(async () => {
    document.body.style.overflow = '';
    await TestBed.configureTestingModule({
      imports: [
        OverlayHostComponent,
        FieldHostComponent,
        StatesAndSlotsHostComponent,
        BlueCourtHostComponent,
      ],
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

  afterEach(() => {
    document.body.style.overflow = '';
  });

  it('Dialog opens as accessible modal, closes on Escape, and restores focus to trigger', async () => {
    const fixture = TestBed.createComponent(OverlayHostComponent);
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector(
      '[data-testid="dlg-trigger"]',
    ) as HTMLButtonElement;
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

  it('Escape closes only the top stacked layer and keeps body scroll locked while a lower layer remains open', async () => {
    const fixture = TestBed.createComponent(OverlayHostComponent);
    await fixture.whenStable();

    // Open Drawer, then Dialog over Drawer
    const drawerTrigger = fixture.nativeElement.querySelector(
      '[data-testid="drw-trigger"]',
    ) as HTMLButtonElement;
    drawerTrigger.focus();
    drawerTrigger.click();
    await fixture.whenStable();

    const nestedTrigger = fixture.nativeElement.querySelector(
      '[data-testid="open-nested-dlg"]',
    ) as HTMLButtonElement;
    nestedTrigger.focus();
    nestedTrigger.click();
    await fixture.whenStable();

    expect(fixture.componentInstance.drawerOpen()).toBe(true);
    expect(fixture.componentInstance.nestedDialogOpen()).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');

    // First Escape closes only the top Dialog; Drawer remains open and scroll stays locked
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.componentInstance.nestedDialogOpen()).toBe(false);
    expect(fixture.componentInstance.drawerOpen()).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(nestedTrigger);

    // Second Escape closes the Drawer and unlocks scroll
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.componentInstance.drawerOpen()).toBe(false);
    expect(document.body.style.overflow).toBe('');
    expect(document.activeElement).toBe(drawerTrigger);

    // Also verify Select inside Dialog: one Escape closes only Select, keeping Dialog open
    const dlgTrigger = fixture.nativeElement.querySelector(
      '[data-testid="dlg-trigger"]',
    ) as HTMLButtonElement;
    dlgTrigger.focus();
    dlgTrigger.click();
    await fixture.whenStable();

    const selectBtn = fixture.nativeElement.querySelector(
      '[role="dialog"] button[role="combobox"]',
    ) as HTMLButtonElement;
    selectBtn.focus();
    selectBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    expect(selectBtn.getAttribute('aria-expanded')).toBe('true');

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(selectBtn.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.dialogOpen()).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    expect(document.activeElement).toBe(selectBtn);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.componentInstance.dialogOpen()).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });

  it('AC-07-07: Select can be opened and operated completely with keyboard (Enter, ArrowDown, Enter and Space)', async () => {
    const fixture = TestBed.createComponent(FieldHostComponent);
    await fixture.whenStable();

    const combobox = fixture.nativeElement.querySelector(
      'button[role="combobox"]',
    ) as HTMLButtonElement;

    // 1. Open with Enter, focus moves into listbox option, ArrowDown + Enter selects Fútbol 5
    combobox.focus();
    combobox.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();

    expect(combobox.getAttribute('aria-expanded')).toBe('true');
    const activeAfterOpen = document.activeElement as HTMLElement;
    expect(activeAfterOpen?.getAttribute('role')).toBe('option');

    activeAfterOpen.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await fixture.whenStable();

    const activeAfterArrow = document.activeElement as HTMLElement;
    activeAfterArrow.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.componentInstance.sport()).toBe('FOOTBALL_5');
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(combobox);

    // 2. Open with Space, ArrowDown + Space selects Tenis
    combobox.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await fixture.whenStable();

    expect(combobox.getAttribute('aria-expanded')).toBe('true');
    const activeOnSpace = document.activeElement as HTMLElement;
    expect(activeOnSpace?.getAttribute('role')).toBe('option');

    activeOnSpace.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await fixture.whenStable();

    const activeNext = document.activeElement as HTMLElement;
    activeNext.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }));
    await fixture.whenStable();
    await Promise.resolve();

    expect(fixture.componentInstance.sport()).toBe('TENNIS');
    expect(combobox.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(combobox);
  });

  it('AC-07-02 & AC-07-07: Field ties label/error, language toggle matches visible text and keeps typed input', async () => {
    const fixture = TestBed.createComponent(FieldHostComponent);
    await fixture.whenStable();

    const langButtons = Array.from(
      fixture.nativeElement.querySelectorAll('app-language-toggle button'),
    ) as HTMLButtonElement[];
    expect(langButtons[0].hasAttribute('aria-label')).toBe(false);
    expect(langButtons[0].textContent?.trim()).toContain('ES');
    expect(langButtons[1].textContent?.trim()).toContain('EN');

    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    const input = fixture.nativeElement.querySelector(
      '[data-testid="email-input"]',
    ) as HTMLInputElement;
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
  });

  it('AC-07-08: renders SlotButton states, focusable DataTable scroll region, and loading/empty/error states', async () => {
    const fixture = TestBed.createComponent(StatesAndSlotsHostComponent);
    await fixture.whenStable();

    const availBtn = fixture.nativeElement.querySelector(
      '[data-testid="slot-avail"] button',
    ) as HTMLButtonElement;
    expect(availBtn).not.toBeNull();
    expect(availBtn.getAttribute('aria-pressed')).toBe('false');
    // WCAG 2.5.3 Label in Name: no generated aria-label; accessible text includes hour, court and price
    expect(availBtn.hasAttribute('aria-label')).toBe(false);
    expect(availBtn.textContent).toContain('18:00');
    expect(availBtn.textContent).toContain('Cancha 1');
    expect(availBtn.textContent).toContain('24.000');
    availBtn.click();
    expect(fixture.componentInstance.selectedCount()).toBe(1);

    const selBtn = fixture.nativeElement.querySelector(
      '[data-testid="slot-sel"] button',
    ) as HTMLButtonElement;
    expect(selBtn.getAttribute('aria-pressed')).toBe('true');
    expect(selBtn.hasAttribute('aria-label')).toBe(false);
    expect(selBtn.textContent).toContain('19:30');
    expect(selBtn.textContent).toContain('Cancha 2');
    expect(selBtn.textContent).toContain('32.000');
    expect(selBtn.className).toContain('bg-ball');

    const heldHost = fixture.nativeElement.querySelector('[data-testid="slot-held"]') as HTMLElement;
    expect(heldHost.querySelector('button')).toBeNull();
    expect(heldHost.textContent).toContain('Reservándose');

    const takenHost = fixture.nativeElement.querySelector(
      '[data-testid="slot-taken"]',
    ) as HTMLElement;
    expect(takenHost.textContent).toContain('Ocupado');
    const notifyBtn = takenHost.querySelector('button') as HTMLButtonElement;
    expect(notifyBtn.textContent?.trim()).toBe('Avisame');
    notifyBtn.click();
    expect(fixture.componentInstance.alertCount()).toBe(1);

    // Focusable scrollable table container for keyboard users (axe scrollable-region-focusable)
    const tableScrollRegion = fixture.nativeElement.querySelector(
      'app-data-table [role="region"]',
    ) as HTMLElement;
    expect(tableScrollRegion?.getAttribute('tabindex')).toBe('0');

    expect(
      fixture.nativeElement.querySelector('[data-testid="state-loading"] [aria-busy="true"]'),
    ).not.toBeNull();
    expect(
      fixture.nativeElement.querySelector('[data-testid="state-empty"] h2')?.textContent?.trim(),
    ).toBe('No bookings');
    expect(
      fixture.nativeElement.querySelector('[data-testid="state-empty-h3"] h3')?.textContent?.trim(),
    ).toBe('Nested empty');
    expect(
      fixture.nativeElement.querySelector('[data-testid="state-error"] h2')?.textContent?.trim(),
    ).toBe('Load failed');
    expect(
      fixture.nativeElement.querySelector('[data-testid="state-error-h3"] h3')?.textContent?.trim(),
    ).toBe('Nested error');
    const retryBtn = fixture.nativeElement.querySelector(
      '[data-testid="state-error"] button',
    ) as HTMLButtonElement;
    retryBtn.click();
    expect(fixture.componentInstance.retryCount()).toBe(1);

    expect(fixture.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    const nextBtn = fixture.nativeElement.querySelectorAll(
      'app-pagination button',
    )[1] as HTMLButtonElement;
    nextBtn.click();
    expect(fixture.componentInstance.page()).toBe(1);
  });

  it('Blue court components: PageHero, ClubHero sport switch, SportTabs, CourtPlan and BookingBar work together', async () => {
    const fixture = TestBed.createComponent(BlueCourtHostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-page-hero h1')?.textContent?.trim()).toBe('¿Dónde jugás?');
    expect(el.querySelector('app-page-hero img')?.getAttribute('src')).toBe('/art/ball.svg');

    // ClubHero starts with padel art inside CourtScene and normal hero class
    const heroImages = el.querySelectorAll('app-club-hero app-court-scene image');
    expect(heroImages[0]?.getAttribute('href')).toBe('/art/court-padel.svg');
    expect(el.querySelector('app-club-hero h2')?.className).toContain('text-hero');

    // Long club name switches to text-hero-long
    fixture.componentInstance.clubName.set('Complejo Deportivo General Paz');
    await fixture.whenStable();
    expect(el.querySelector('app-club-hero h2')?.className).toContain('text-hero-long');

    // Changing sport updates CourtScene to football art
    fixture.componentInstance.sport.set('FOOTBALL_5');
    await fixture.whenStable();
    const updatedHrefs = Array.from(
      el.querySelectorAll('app-club-hero app-court-scene image'),
    ).map((img) => img.getAttribute('href'));
    expect(updatedHrefs).toContain('/art/court-football5.svg');

    // SportTabs toggles selection and aria-pressed
    const tabButtons = Array.from(
      el.querySelectorAll('app-sport-tabs button'),
    ) as HTMLButtonElement[];
    expect(tabButtons.map((b) => b.textContent?.trim())).toEqual([
      'Todos',
      'Pádel',
      'Fútbol 5',
      'Tenis',
    ]);
    expect(tabButtons[0].getAttribute('aria-pressed')).toBe('true');
    tabButtons[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.tabSport()).toBe('FOOTBALL_5');
    expect(tabButtons[2].getAttribute('aria-pressed')).toBe('true');

    // CourtPlan renders both color file and monochrome SVG
    const plans = el.querySelectorAll('app-court-plan');
    expect(plans[0].querySelector('img')?.getAttribute('src')).toBe('/art/plan-padel.svg');
    expect(plans[1].querySelector('svg')).not.toBeNull();

    // BookingBar emits action
    const bookBtn = el.querySelector('app-booking-bar button') as HTMLButtonElement;
    expect(bookBtn.textContent?.trim()).toBe('Reservar');
    bookBtn.click();
    expect(fixture.componentInstance.booked()).toBe(1);
  });

  it('Signal Forms [formField]: input and select inside app-field reflect field error rather than untouched invalid state', async () => {
    @Component({
      imports: [FormField, FieldComponent, InputDirective, SelectComponent],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `
        <app-field label="Email" [required]="true" [error]="emailError()">
          <input appInput data-testid="sf-input" type="email" [formField]="sfForm.email" />
        </app-field>
        <app-field label="Sport" [required]="true" [error]="sportError()">
          <app-select
            data-testid="sf-select"
            [options]="sports"
            [formField]="sfForm.sport"
          />
        </app-field>
      `,
    })
    class SignalFormHostComponent {
      readonly emailError = signal('');
      readonly sportError = signal('');
      readonly sports: readonly SelectOption<string>[] = [
        { value: 'PADEL', label: 'Pádel' },
        { value: 'TENNIS', label: 'Tenis' },
      ];
      readonly model = signal<{ email: string; sport: string | null }>({
        email: '',
        sport: null,
      });
      readonly sfForm = form(this.model, (path) => {
        required(path.email);
        required(path.sport);
      });
    }

    const fixture = TestBed.createComponent(SignalFormHostComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('[data-testid="sf-input"]') as HTMLInputElement;
    const selectTrigger = fixture.nativeElement.querySelector(
      '[data-testid="sf-select"] button[role="combobox"]',
    ) as HTMLButtonElement;

    // Required empty controls start without aria-invalid and without border-danger
    expect(fixture.componentInstance.sfForm.email().invalid()).toBe(true);
    expect(fixture.componentInstance.sfForm.sport().invalid()).toBe(true);
    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.className).not.toContain('border-danger');
    expect(selectTrigger.getAttribute('aria-invalid')).toBeNull();
    expect(selectTrigger.className).not.toContain('border-danger');

    // Showing field errors adds aria-invalid and border-danger
    fixture.componentInstance.emailError.set('Ingresá tu email.');
    fixture.componentInstance.sportError.set('Elegí un deporte.');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.className).toContain('border-danger');
    expect(selectTrigger.getAttribute('aria-invalid')).toBe('true');
    expect(selectTrigger.className).toContain('border-danger');

    // Clearing field errors removes aria-invalid and border-danger
    fixture.componentInstance.emailError.set('');
    fixture.componentInstance.sportError.set('');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(input.getAttribute('aria-invalid')).toBeNull();
    expect(input.className).not.toContain('border-danger');
    expect(selectTrigger.getAttribute('aria-invalid')).toBeNull();
    expect(selectTrigger.className).not.toContain('border-danger');
  });
});
