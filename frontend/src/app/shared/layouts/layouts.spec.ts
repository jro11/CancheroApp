import { provideHttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { BehaviorSubject, Observable, of } from 'rxjs';
import commonEs from '../../../../public/i18n/common/es.json';
import { SessionService } from '../../core/session/session.service';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';
import { PlayerLayoutComponent } from './player-layout/player-layout.component';

@Injectable()
class CommonEsLoader implements TranslocoLoader {
  getTranslation(): Observable<Translation> {
    return of(commonEs as unknown as Translation);
  }
}

describe('PlayerLayoutComponent and AdminLayoutComponent', () => {
  it('PlayerLayout renders LanguageToggle and footer legal links including Botón de arrepentimiento', async () => {
    await TestBed.configureTestingModule({
      imports: [PlayerLayoutComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: CommonEsLoader,
        }),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(PlayerLayoutComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelector('app-language-toggle')).not.toBeNull();
    const footerLinks = Array.from(el.querySelectorAll('footer a')).map((a) => ({
      href: a.getAttribute('href'),
      text: a.textContent?.trim(),
    }));
    expect(footerLinks).toContainEqual({ href: '/legal/privacidad', text: 'Privacidad' });
    expect(footerLinks).toContainEqual({ href: '/legal/terminos', text: 'Términos' });
    expect(footerLinks).toContainEqual({
      href: '/arrepentimiento',
      text: 'Botón de arrepentimiento',
    });
  });

  it('AC-08-03: AdminLayout hides Statistics and Team for STAFF and shows read-only tag; shows all for OWNER', async () => {
    const paramMap$ = new BehaviorSubject(convertToParamMap({ clubId: 'club-1' }));

    await TestBed.configureTestingModule({
      imports: [AdminLayoutComponent],
      providers: [
        provideHttpClient(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            paramMap: paramMap$.asObservable(),
            snapshot: { paramMap: paramMap$.value },
          },
        },
        provideTransloco({
          config: {
            availableLangs: ['es', 'en'],
            defaultLang: 'es',
            reRenderOnLangChange: true,
          },
          loader: CommonEsLoader,
        }),
      ],
    }).compileComponents();

    const session = TestBed.inject(SessionService);
    session.setSession({
      authenticated: true,
      demo: false,
      user: {
        id: 'u-1',
        email: 'staff@example.com',
        fullName: 'Sam Staff',
        phone: null,
        locale: 'es',
        emailVerified: true,
      },
      memberships: [
        { clubId: 'club-1', clubSlug: 'club-demo', clubName: 'Club Demo', role: 'STAFF' },
      ],
    });

    const fixture = TestBed.createComponent(AdminLayoutComponent);
    await fixture.whenStable();

    const aside = fixture.nativeElement.querySelector('aside') as HTMLElement;
    expect(aside.textContent).toContain('Agenda');
    expect(aside.textContent).toContain('Reservas');
    expect(aside.textContent).toContain('Turnos fijos');
    expect(aside.textContent).toContain('Solo lectura');
    expect(aside.textContent).not.toContain('Estadísticas');
    expect(aside.textContent).not.toContain('Equipo');

    session.setSession({
      authenticated: true,
      demo: false,
      user: {
        id: 'u-2',
        email: 'owner@example.com',
        fullName: 'Olivia Owner',
        phone: null,
        locale: 'es',
        emailVerified: true,
      },
      memberships: [
        { clubId: 'club-1', clubSlug: 'club-demo', clubName: 'Club Demo', role: 'OWNER' },
      ],
    });
    await fixture.whenStable();

    expect(aside.textContent).toContain('Estadísticas');
    expect(aside.textContent).toContain('Equipo');
    expect(aside.textContent).not.toContain('Solo lectura');
  });
});
