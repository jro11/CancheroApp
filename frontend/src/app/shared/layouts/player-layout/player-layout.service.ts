import { Injectable, signal, TemplateRef } from '@angular/core';

export type PlayerHeaderTone = 'surface' | 'court';

@Injectable({ providedIn: 'root' })
export class PlayerLayoutService {
  private readonly _headerTone = signal<PlayerHeaderTone>('surface');
  private readonly _splitHero = signal<TemplateRef<unknown> | null>(null);

  readonly headerTone = this._headerTone.asReadonly();
  readonly splitHero = this._splitHero.asReadonly();

  setHeaderTone(tone: PlayerHeaderTone): void {
    this._headerTone.set(tone);
  }

  setSplitHero(template: TemplateRef<unknown> | null): void {
    this._splitHero.set(template);
  }

  reset(): void {
    this._headerTone.set('surface');
    this._splitHero.set(null);
  }
}
