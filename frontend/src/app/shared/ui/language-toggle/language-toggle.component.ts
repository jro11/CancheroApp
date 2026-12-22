import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLang, LocaleService } from '../../../core/i18n/locale.service';
import { SessionService } from '../../../core/session/session.service';

@Component({
  selector: 'app-language-toggle',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="group"
      [attr.aria-label]="'a11y.languageSelector' | transloco"
      class="inline-flex shrink-0 rounded-[var(--radius-control)] border p-0.5"
      [class.border-control]="surface() === 'light'"
      [class.bg-surface]="surface() === 'light'"
      [class.border-surface/40]="surface() === 'dark'"
      [class.bg-court-strong]="surface() === 'dark'"
    >
      @for (code of langs; track code) {
        <button
          type="button"
          [attr.aria-pressed]="locale.lang() === code ? 'true' : 'false'"
          (click)="select(code)"
          class="min-h-[44px] min-w-[44px] rounded-[2px] px-2.5 text-small font-semibold transition-colors duration-[var(--motion-fast)]"
          [class.bg-court]="surface() === 'light' && locale.lang() === code"
          [class.text-surface]="
            (surface() === 'light' && locale.lang() === code) ||
            (surface() === 'dark' && locale.lang() !== code)
          "
          [class.text-ink]="surface() === 'light' && locale.lang() !== code"
          [class.hover:bg-bg]="surface() === 'light' && locale.lang() !== code"
          [class.bg-surface]="surface() === 'dark' && locale.lang() === code"
          [class.text-court-strong]="surface() === 'dark' && locale.lang() === code"
          [class.hover:bg-court]="surface() === 'dark' && locale.lang() !== code"
        >
          {{ ('lang.' + code) | transloco }}<span class="sr-only"> ({{ ('lang.' + code + 'Full') | transloco }})</span>
        </button>
      }
    </div>
  `,
})
export class LanguageToggleComponent {
  protected readonly locale = inject(LocaleService);
  private readonly session = inject(SessionService);

  readonly surface = input<'light' | 'dark'>('light');
  protected readonly langs: readonly AppLang[] = ['es', 'en'];

  protected select(lang: AppLang): void {
    if (this.locale.lang() === lang) {
      return;
    }
    void this.locale.setLang(lang, {
      persist: true,
      syncProfile: true,
      authenticated: this.session.authenticated(),
    });
  }
}
