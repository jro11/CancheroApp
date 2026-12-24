import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Api } from '../../api/api';
import { resendVerification } from '../../api/fn/auth/resend-verification';
import { verifyEmail } from '../../api/fn/auth/verify-email';
import { LocaleService } from '../../core/i18n/locale.service';
import { SessionService } from '../../core/session/session.service';
import { ButtonComponent, SkeletonComponent } from '../../shared/ui';
import {
  resolveServerErrorMessage,
  ServerErrorState,
  toServerErrorState,
} from './auth.utils';

type VerifyViewState = 'missing-token' | 'verifying' | 'success' | 'invalid-token' | 'error';

@Component({
  selector: 'app-verify-email-page',
  imports: [RouterLink, TranslocoPipe, ButtonComponent, SkeletonComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="court-container py-10 min-[700px]:py-14">
      <div class="mx-auto w-full max-w-[27.5rem]">
        <h1 class="text-title text-ink">{{ 'auth.verifyEmail.heading' | transloco }}</h1>

        @switch (viewState()) {
          @case ('verifying') {
            <div class="mt-6" role="status" aria-live="polite">
              <p class="mb-4 text-body text-muted">
                {{ 'auth.verifyEmail.verifying' | transloco }}
              </p>
              <app-skeleton variant="line" [count]="2" [label]="'auth.verifyEmail.verifying' | transloco" />
            </div>
          }

          @case ('missing-token') {
            <div role="alert" class="mt-6 border-2 border-danger bg-surface px-4 py-4">
              <h2 class="text-lead text-ink">
                {{ 'auth.verifyEmail.missingTokenTitle' | transloco }}
              </h2>
              <p class="mt-2 text-body text-muted">
                {{ 'auth.verifyEmail.missingTokenBody' | transloco }}
              </p>
            </div>
            <div class="mt-6 flex flex-wrap gap-3">
              <a
                routerLink="/clubes"
                class="inline-flex min-h-[3.375rem] items-center justify-center bg-ink px-6 py-3 text-action text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
              >
                {{ 'auth.common.backToClubs' | transloco }}
              </a>
            </div>
          }

          @case ('success') {
            <div
              role="status"
              aria-live="polite"
              class="mt-6 border-2 border-turf bg-surface px-4 py-4"
            >
              <h2 class="text-lead text-ink">{{ 'auth.verifyEmail.successTitle' | transloco }}</h2>
              <p class="mt-2 text-body text-muted">
                {{ 'auth.verifyEmail.successBody' | transloco }}
              </p>
            </div>
            <div class="mt-6 flex flex-wrap items-center gap-4">
              @if (session.authenticated()) {
                <a
                  routerLink="/mi-cuenta"
                  class="inline-flex min-h-[3.375rem] items-center justify-center bg-ink px-6 py-3 text-action text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
                >
                  {{ 'auth.common.goToAccount' | transloco }}
                </a>
              }
              <a
                routerLink="/clubes"
                class="inline-flex min-h-[2.75rem] items-center justify-center border-2 border-ink bg-surface px-5 py-2.5 text-body font-bold text-ink no-underline transition-colors duration-[var(--motion-fast)] hover:bg-taken"
              >
                {{ 'auth.common.backToClubs' | transloco }}
              </a>
            </div>
          }

          @case ('invalid-token') {
            <div role="alert" class="mt-6 border-2 border-danger bg-surface px-4 py-4">
              <h2 class="text-lead text-ink">
                {{ 'auth.verifyEmail.invalidTokenTitle' | transloco }}
              </h2>
              <p class="mt-2 text-body text-muted">
                {{ 'auth.verifyEmail.invalidTokenBody' | transloco }}
              </p>
            </div>

            @if (resendNotice()) {
              <div
                role="status"
                aria-live="polite"
                class="mt-4 border-2 border-turf bg-surface px-4 py-3 text-small font-semibold text-ink"
              >
                {{ 'auth.verifyEmail.resentNotice' | transloco }}
              </div>
            }

            @if (resendErrorMessage()) {
              <div
                role="alert"
                class="mt-4 border-2 border-danger bg-surface px-4 py-3 text-small font-semibold text-danger"
              >
                {{ resendErrorMessage() }}
              </div>
            }

            <div class="mt-6 flex flex-wrap items-center gap-4">
              @if (session.authenticated()) {
                <app-button
                  variant="primary"
                  [busy]="resending()"
                  (click)="onResendVerification()"
                >
                  {{
                    (resending() ? 'auth.verifyEmail.resending' : 'auth.verifyEmail.resendButton')
                      | transloco
                  }}
                </app-button>
              } @else {
                <p class="w-full text-small text-muted">
                  {{ 'auth.verifyEmail.signInHint' | transloco }}
                </p>
                <a
                  routerLink="/ingresar"
                  class="inline-flex min-h-[3.375rem] items-center justify-center bg-ink px-6 py-3 text-action text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
                >
                  {{ 'auth.common.backToLogin' | transloco }}
                </a>
              }
            </div>
          }

          @case ('error') {
            <div role="alert" class="mt-6 border-2 border-danger bg-surface px-4 py-4">
              <p class="text-body font-semibold text-danger">{{ errorMessage() }}</p>
            </div>
            <div class="mt-6 flex flex-wrap items-center gap-4">
              <app-button variant="primary" (click)="verifyCurrentToken()">
                {{ 'auth.verifyEmail.retry' | transloco }}
              </app-button>
              <a
                routerLink="/clubes"
                class="text-body font-bold text-court underline decoration-2 underline-offset-4 hover:text-court-strong"
              >
                {{ 'auth.common.backToClubs' | transloco }}
              </a>
            </div>
          }
        }
      </div>
    </section>
  `,
})
export class VerifyEmailPageComponent implements OnInit {
  private readonly api = inject(Api);
  protected readonly session = inject(SessionService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly transloco = inject(TranslocoService);
  private readonly locale = inject(LocaleService);

  private readonly token = signal<string | null>(null);
  protected readonly viewState = signal<VerifyViewState>('missing-token');
  protected readonly serverError = signal<ServerErrorState | null>(null);
  protected readonly resending = signal(false);
  protected readonly resendNotice = signal(false);
  protected readonly resendError = signal<ServerErrorState | null>(null);

  protected readonly errorMessage = computed(() =>
    resolveServerErrorMessage(this.serverError(), this.transloco, this.locale.lang()),
  );

  protected readonly resendErrorMessage = computed(() =>
    resolveServerErrorMessage(this.resendError(), this.transloco, this.locale.lang()),
  );

  ngOnInit(): void {
    const rawToken = this.route.snapshot.queryParamMap.get('token')?.trim() ?? '';
    if (!rawToken) {
      this.viewState.set('missing-token');
      return;
    }

    this.token.set(rawToken);
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { token: null },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
    void this.verifyCurrentToken();
  }

  protected async verifyCurrentToken(): Promise<void> {
    const currentToken = this.token();
    if (!currentToken) {
      this.viewState.set('missing-token');
      return;
    }

    this.serverError.set(null);
    this.viewState.set('verifying');

    try {
      await this.api.invoke(verifyEmail, { body: { token: currentToken } });
      this.token.set(null);
      if (this.session.authenticated()) {
        await this.session.load();
      }
      this.viewState.set('success');
    } catch (error: unknown) {
      const mapped = toServerErrorState(error);
      this.serverError.set(mapped);
      if (mapped.code === 'TOKEN_INVALID' || mapped.code === 'VALIDATION_FAILED') {
        this.token.set(null);
        this.viewState.set('invalid-token');
      } else {
        this.viewState.set('error');
      }
    }
  }

  protected async onResendVerification(): Promise<void> {
    if (this.resending()) {
      return;
    }

    this.resendError.set(null);
    this.resendNotice.set(false);
    this.resending.set(true);

    try {
      await this.api.invoke(resendVerification);
      this.resendNotice.set(true);
    } catch (error: unknown) {
      this.resendError.set(toServerErrorState(error));
    } finally {
      this.resending.set(false);
    }
  }
}
