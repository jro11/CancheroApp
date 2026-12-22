import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  isDevMode,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';
import { SessionService } from '../../../core/session/session.service';
import { DrawerComponent } from '../../ui/drawer/drawer.component';
import { LanguageToggleComponent } from '../../ui/language-toggle/language-toggle.component';

@Component({
  selector: 'app-player-layout',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    TranslocoPipe,
    LanguageToggleComponent,
    DrawerComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-dvh flex-col bg-bg text-ink">
      <a href="#main-content" class="skip-link" (click)="skipToMain($event)">
        {{ 'a11y.skipToContent' | transloco }}
      </a>

      <header class="sticky top-0 z-30 border-b border-line bg-surface">
        <div
          class="court-container flex min-h-[64px] flex-wrap items-center justify-between gap-x-3 gap-y-2 py-2"
        >
          <div class="flex min-w-0 items-center gap-6">
            <a
              routerLink="/"
              class="inline-flex min-h-[44px] min-w-0 items-center gap-2.5 text-ink no-underline"
            >
              <svg
                aria-hidden="true"
                class="h-6 w-6 shrink-0 text-court"
                viewBox="0 0 24 24"
                fill="none"
              >
                <rect x="2" y="4" width="20" height="16" stroke="currentColor" stroke-width="2" />
                <line x1="12" y1="4" x2="12" y2="20" stroke="currentColor" stroke-width="2" />
                <rect x="14.5" y="9" width="5" height="6" fill="var(--color-ball)" />
              </svg>
              <span class="truncate text-slot font-bold tracking-tight uppercase">
                {{ 'app.name' | transloco }}
              </span>
            </a>

            <nav
              [attr.aria-label]="'a11y.mainNavigation' | transloco"
              class="hidden items-center gap-1 md:flex"
            >
              <a
                routerLink="/clubes"
                routerLinkActive="bg-court-tint text-court-strong"
                class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 text-small font-semibold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg"
              >
                {{ 'nav.clubs' | transloco }}
              </a>

              @if (session.loaded()) {
                @if (session.memberships().length > 0) {
                  <a
                    routerLink="/admin"
                    routerLinkActive="bg-court-tint text-court-strong"
                    class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 text-small font-semibold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg"
                  >
                    {{ 'nav.admin' | transloco }}
                  </a>
                }

                @if (session.authenticated()) {
                  <a
                    routerLink="/mi-cuenta"
                    routerLinkActive="bg-court-tint text-court-strong"
                    class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 text-small font-semibold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg"
                  >
                    {{ 'nav.account' | transloco }}
                  </a>
                } @else {
                  <a
                    routerLink="/ingresar"
                    routerLinkActive="bg-court-tint text-court-strong"
                    class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 text-small font-semibold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg"
                  >
                    {{ 'nav.signIn' | transloco }}
                  </a>
                }
              }

              @if (devMode) {
                <a
                  routerLink="/dev/ui"
                  routerLinkActive="bg-court-tint text-court-strong"
                  class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] px-3 text-small font-semibold text-muted no-underline transition-colors duration-[var(--motion-fast)] hover:bg-bg hover:text-ink"
                >
                  {{ 'nav.devUi' | transloco }}
                </a>
              }
            </nav>
          </div>

          <div class="flex shrink-0 flex-wrap items-center gap-2">
            <app-language-toggle />

            <button
              type="button"
              [attr.aria-label]="'a11y.openMenu' | transloco"
              [attr.aria-expanded]="mobileMenuOpen()"
              (click)="mobileMenuOpen.set(true)"
              class="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[var(--radius-control)] border border-control bg-surface text-ink transition-colors duration-[var(--motion-fast)] hover:bg-bg md:hidden"
            >
              <svg aria-hidden="true" class="h-5 w-5" viewBox="0 0 20 20" fill="none">
                <path
                  d="M3 5H17M3 10H17M3 15H17"
                  stroke="currentColor"
                  stroke-width="1.75"
                  stroke-linecap="square"
                />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <main #mainContent id="main-content" tabindex="-1" class="flex-1 focus:outline-none">
        <router-outlet />
      </main>

      <footer class="border-t border-line bg-surface">
        <div
          class="court-container flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <p class="text-small text-muted">
            {{ 'footer.copyright' | transloco }}
          </p>

          <nav
            [attr.aria-label]="'footer.legalNavigation' | transloco"
            class="flex flex-wrap items-center gap-x-4 gap-y-2"
          >
            <a
              routerLink="/legal/privacidad"
              class="inline-flex min-h-[44px] items-center text-small text-muted underline-offset-4 hover:text-court hover:underline"
            >
              {{ 'footer.privacy' | transloco }}
            </a>
            <a
              routerLink="/legal/terminos"
              class="inline-flex min-h-[44px] items-center text-small text-muted underline-offset-4 hover:text-court hover:underline"
            >
              {{ 'footer.terms' | transloco }}
            </a>
            <a
              routerLink="/arrepentimiento"
              class="inline-flex min-h-[44px] items-center rounded-[var(--radius-control)] border border-control px-3 text-small font-semibold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:border-court hover:text-court"
            >
              {{ 'footer.regretButton' | transloco }}
            </a>
          </nav>
        </div>
      </footer>

      <app-drawer [(open)]="mobileMenuOpen" [title]="'app.name' | transloco" side="right">
        <nav
          [attr.aria-label]="'a11y.mainNavigation' | transloco"
          class="flex flex-col divide-y divide-line"
        >
          <a
            routerLink="/clubes"
            (click)="mobileMenuOpen.set(false)"
            class="flex min-h-[48px] items-center text-body font-semibold text-ink no-underline hover:text-court"
          >
            {{ 'nav.clubs' | transloco }}
          </a>
          @if (session.loaded()) {
            @if (session.memberships().length > 0) {
              <a
                routerLink="/admin"
                (click)="mobileMenuOpen.set(false)"
                class="flex min-h-[48px] items-center text-body font-semibold text-ink no-underline hover:text-court"
              >
                {{ 'nav.admin' | transloco }}
              </a>
            }
            @if (session.authenticated()) {
              <a
                routerLink="/mi-cuenta"
                (click)="mobileMenuOpen.set(false)"
                class="flex min-h-[48px] items-center text-body font-semibold text-ink no-underline hover:text-court"
              >
                {{ 'nav.account' | transloco }}
              </a>
            } @else {
              <a
                routerLink="/ingresar"
                (click)="mobileMenuOpen.set(false)"
                class="flex min-h-[48px] items-center text-body font-semibold text-ink no-underline hover:text-court"
              >
                {{ 'nav.signIn' | transloco }}
              </a>
            }
          }
          @if (devMode) {
            <a
              routerLink="/dev/ui"
              (click)="mobileMenuOpen.set(false)"
              class="flex min-h-[48px] items-center text-body font-semibold text-muted no-underline hover:text-court"
            >
              {{ 'nav.devUi' | transloco }}
            </a>
          }
        </nav>
      </app-drawer>
    </div>
  `,
})
export class PlayerLayoutComponent {
  protected readonly session = inject(SessionService);
  protected readonly devMode = isDevMode();
  protected readonly mobileMenuOpen = signal(false);

  private readonly mainContent = viewChild<ElementRef<HTMLElement>>('mainContent');

  protected skipToMain(event: Event): void {
    event.preventDefault();
    const target = this.mainContent()?.nativeElement;
    if (target) {
      target.focus();
      target.scrollIntoView?.({ block: 'start' });
    }
  }
}
