import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { AppLang, LocaleService } from '../../../core/i18n/locale.service';
import { SessionService } from '../../../core/session/session.service';

export type LanguageToggleSurface = 'light' | 'dark' | 'hero';

@Component({
  selector: 'app-language-toggle',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      role="group"
      [attr.aria-label]="'a11y.languageSelector' | transloco"
      class="inline-flex shrink-0 rounded-[var(--radius-ui)]"
      [class.bg-surface]="surface() === 'hero' || surface() === 'light'"
      [class.border-2]="surface() === 'light'"
      [class.border-ink]="surface() === 'light'"
      [class.border]="surface() === 'dark'"
      [class.border-surface/35]="surface() === 'dark'"
      [class.bg-ink]="surface() === 'dark'"
    >
      @for (code of langs; track code) {
        <button
          type="button"
          [attr.aria-pressed]="locale.lang() === code ? 'true' : 'false'"
          (click)="select(code)"
          class="min-h-[2.75rem] min-w-[2.75rem] border-0 px-2.5 text-small font-bold transition-colors duration-[var(--motion-fast)]"
          [class.bg-ink]="(surface() === 'hero' || surface() === 'light') && locale.lang() === code"
          [class.text-surface]="
            ((surface() === 'hero' || surface() === 'light') && locale.lang() === code) ||
            (surface() === 'dark' && locale.lang() !== code)
          "
          [class.bg-surface]="
            ((surface() === 'hero' || surface() === 'light') && locale.lang() !== code) ||
            (surface() === 'dark' && locale.lang() === code)
          "
          [class.text-ink]="
            ((surface() === 'hero' || surface() === 'light') && locale.lang() !== code) ||
            (surface() === 'dark' && locale.lang() === code)
          "
          [class.hover:bg-taken]="
            (surface() === 'hero' || surface() === 'light') && locale.lang() !== code
          "
          [class.hover:bg-court-strong]="surface() === 'dark' && locale.lang() !== code"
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

  readonly surface = input<LanguageToggleSurface>('light');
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
