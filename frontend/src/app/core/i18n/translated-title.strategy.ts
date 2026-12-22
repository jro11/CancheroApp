import { inject, Injectable } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { Subscription } from 'rxjs';
import { APP_NAME } from '../../app.constants';

@Injectable({ providedIn: 'root' })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly transloco = inject(TranslocoService);
  private activeSub?: Subscription;

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const rawTitle = this.buildTitle(snapshot);
    this.activeSub?.unsubscribe();

    if (!rawTitle) {
      this.title.setTitle(APP_NAME);
      return;
    }

    const colonIndex = rawTitle.indexOf(':');
    const stream$ =
      colonIndex > 0
        ? this.transloco.selectTranslate(
            rawTitle.slice(colonIndex + 1),
            {},
            rawTitle.slice(0, colonIndex),
          )
        : this.transloco.selectTranslate(rawTitle);

    this.activeSub = stream$.subscribe((translated) => {
      if (!translated || translated === rawTitle || translated === APP_NAME) {
        this.title.setTitle(APP_NAME);
        return;
      }
      this.title.setTitle(`${translated} · ${APP_NAME}`);
    });
  }
}
