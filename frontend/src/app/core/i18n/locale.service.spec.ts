import { DOCUMENT } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router, TitleStrategy } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable, of } from 'rxjs';
import { LocaleService } from './locale.service';
import { TranslatedTitleStrategy } from './translated-title.strategy';

@Injectable()
class FakeI18nLoader implements TranslocoLoader {
  getTranslation(lang: string): Observable<Translation> {
    if (lang === 'club/es') {
      return of({ list: { title: 'Clubes' } });
    }
    if (lang === 'club/en') {
      return of({ list: { title: 'Clubs' } });
    }
    if (lang === 'en') {
      return of({ notFound: { title: 'Page not found' } });
    }
    return of({ notFound: { title: 'Página no encontrada' } });
  }
}

describe('LocaleService & TranslatedTitleStrategy', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.lang = 'es';
  });

  it('defaults to es and switches html[lang], storage, and page title on language change', async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideRouter([
          {
            path: 'clubes',
            title: 'club:list.title',
            children: [],
          },
        ]),
        { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
            scopes: { keepCasing: true },
          },
          loader: FakeI18nLoader,
        }),
      ],
    }).compileComponents();

    const locale = TestBed.inject(LocaleService);
    const router = TestBed.inject(Router);
    const title = TestBed.inject(Title);
    const doc = TestBed.inject(DOCUMENT);

    await locale.setLang('es', { persist: true, syncProfile: false });
    await router.navigateByUrl('/clubes');

    expect(doc.documentElement.lang).toBe('es');
    expect(localStorage.getItem('doblepared.lang')).toBe('es');
    expect(title.getTitle()).toBe('Clubes · Doble Pared');

    await locale.setLang('en', { persist: true, syncProfile: false });

    expect(doc.documentElement.lang).toBe('en');
    expect(localStorage.getItem('doblepared.lang')).toBe('en');
    expect(title.getTitle()).toBe('Clubs · Doble Pared');
  });

  it('uses browser language on first visit when no stored preference exists', async () => {
    const langSpy = vi.spyOn(navigator, 'languages', 'get').mockReturnValue(['en-US', 'es-AR']);

    try {
      await TestBed.configureTestingModule({
        providers: [
          provideHttpClient(),
          provideTransloco({
            config: {
              availableLangs: ['es', 'en'],
              defaultLang: 'es',
              reRenderOnLangChange: true,
              scopes: { keepCasing: true },
            },
            loader: FakeI18nLoader,
          }),
        ],
      }).compileComponents();

      const locale = TestBed.inject(LocaleService);
      await locale.init();

      expect(locale.lang()).toBe('en');
      expect(document.documentElement.lang).toBe('en');
    } finally {
      langSpy.mockRestore();
    }
  });
});
