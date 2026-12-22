import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Translation, TranslocoLoader } from '@jsverse/transloco';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class TranslocoHttpLoader implements TranslocoLoader {
  private readonly http = inject(HttpClient);

  getTranslation(lang: string): Observable<Translation> {
    const [scopeOrLang, scopedLang] = lang.split('/');
    const url = scopedLang
      ? `/i18n/${scopeOrLang}/${scopedLang}.json`
      : `/i18n/common/${scopeOrLang}.json`;
    return this.http.get<Translation>(url);
  }
}
