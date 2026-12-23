import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { firstValueFrom, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { Api } from '../../api/api';
import { updateProfile } from '../../api/fn/profile/update-profile';
import { Locale } from '../../api/models/locale';
import { Session } from '../../api/models/session';

export type AppLang = Locale;

const STORAGE_KEY = 'doblepared.lang';
const SUPPORTED_LANGS: readonly AppLang[] = ['es', 'en'];

@Injectable({ providedIn: 'root' })
export class LocaleService {
  private readonly transloco = inject(TranslocoService);
  private readonly document = inject(DOCUMENT);
  private readonly api = inject(Api);

  private readonly _lang = signal<AppLang>('es');
  readonly lang = this._lang.asReadonly();

  private hasStoredPreference = false;

  async init(): Promise<void> {
    const stored = this.readStoredLang();
    this.hasStoredPreference = stored !== null;
    const initial: AppLang = stored ?? this.detectBrowserLang();
    await this.applyLang(initial, false);
  }

  async applySessionLocale(session: Session | null): Promise<void> {
    const sessionLocale = session?.user?.locale;
    if (!this.hasStoredPreference && sessionLocale && this.isSupported(sessionLocale)) {
      await this.applyLang(sessionLocale, false);
    }
  }

  async setLang(
    lang: AppLang,
    options: { persist?: boolean; syncProfile?: boolean; authenticated?: boolean } = {},
  ): Promise<void> {
    const { persist = true, syncProfile = true, authenticated = false } = options;

    if (persist) {
      this.writeStoredLang(lang);
      this.hasStoredPreference = true;
    }

    await this.applyLang(lang, false);

    if (syncProfile && authenticated) {
      try {
        await this.api.invoke(updateProfile, { body: { locale: lang } });
      } catch {
        // Language change must remain instant and resilient even if profile sync fails.
      }
    }
  }

  async toggle(authenticated = false): Promise<void> {
    const next: AppLang = this._lang() === 'es' ? 'en' : 'es';
    await this.setLang(next, { persist: true, syncProfile: true, authenticated });
  }

  private async applyLang(lang: AppLang, persist: boolean): Promise<void> {
    if (persist) {
      this.writeStoredLang(lang);
    }

    this._lang.set(lang);
    this.document.documentElement.lang = lang;

    await firstValueFrom(
      forkJoin([
        this.transloco.load(lang).pipe(catchError(() => of({}))),
        this.transloco.load(`errors/${lang}`).pipe(catchError(() => of({}))),
      ]),
    );

    this.transloco.setActiveLang(lang);
  }

  private detectBrowserLang(): AppLang {
    const view = this.document.defaultView;
    const candidates = view?.navigator?.languages?.length
      ? view.navigator.languages
      : view?.navigator?.language
        ? [view.navigator.language]
        : [];

    for (const candidate of candidates) {
      const normalized = candidate.toLowerCase();
      if (normalized.startsWith('es')) {
        return 'es';
      }
      if (normalized.startsWith('en')) {
        return 'en';
      }
    }

    return 'es';
  }

  private readStoredLang(): AppLang | null {
    try {
      const value = this.document.defaultView?.localStorage?.getItem(STORAGE_KEY);
      return value && this.isSupported(value) ? value : null;
    } catch {
      return null;
    }
  }

  private writeStoredLang(lang: AppLang): void {
    try {
      this.document.defaultView?.localStorage?.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }

  private isSupported(value: string): value is AppLang {
    return (SUPPORTED_LANGS as readonly string[]).includes(value);
  }
}
