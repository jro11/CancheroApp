import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import {
  email as emailRule,
  form,
  FormField,
  FormRoot,
  maxLength,
  required,
  validate,
} from '@angular/forms/signals';
import { RouterLink } from '@angular/router';
import { TranslocoPipe, TranslocoService } from '@jsverse/transloco';
import { Api } from '../../api/api';
import { resendBookingLink } from '../../api/fn/bookings/resend-booking-link';
import { LocaleService } from '../../core/i18n/locale.service';
import { ButtonComponent, FieldComponent, InputDirective } from '../../shared/ui';
import {
  firstFieldErrorKind,
  MAX_EMAIL_LENGTH,
  resolveFieldErrorCode,
  resolveServerErrorMessage,
  ServerErrorState,
  toServerErrorState,
} from '../auth/auth.utils';

const MAX_REFERENCE_LENGTH = 32;

@Component({
  selector: 'app-regret-page',
  imports: [
    FormField,
    FormRoot,
    RouterLink,
    TranslocoPipe,
    ButtonComponent,
    FieldComponent,
    InputDirective,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="court-container py-10 min-[700px]:py-14">
      <div class="mx-auto w-full max-w-[27.5rem]">
        <h1 class="text-title text-ink">{{ 'home.regret.heading' | transloco }}</h1>

        @if (submitted()) {
          <div
            role="status"
            aria-live="polite"
            class="mt-6 border-2 border-ink bg-surface px-4 py-4"
          >
            <h2 class="text-lead text-ink">{{ 'home.regret.sentTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-muted">{{ 'home.regret.sentBody' | transloco }}</p>
          </div>

          <div class="mt-6 flex flex-wrap items-center gap-4">
            <a
              routerLink="/clubes"
              class="inline-flex min-h-[3.375rem] items-center justify-center bg-ink px-6 py-3 text-action text-surface no-underline transition-colors duration-[var(--motion-fast)] hover:bg-court-strong"
            >
              {{ 'home.regret.backToClubs' | transloco }}
            </a>
            <app-button variant="quiet" (click)="resetForm()">
              {{ 'home.regret.sendAnother' | transloco }}
            </app-button>
          </div>
        } @else {
          <p class="mt-2 text-body text-muted">{{ 'home.regret.subtitle' | transloco }}</p>

          @if (bannerMessage()) {
            <div
              role="alert"
              class="mt-6 border-2 border-danger bg-surface px-4 py-3 text-small font-semibold text-danger"
            >
              {{ bannerMessage() }}
            </div>
          }

          <form [formRoot]="regretForm" novalidate class="mt-6 flex flex-col gap-5">
            <app-field
              [label]="'home.regret.referenceLabel' | transloco"
              [required]="true"
              [help]="'home.regret.referenceHelp' | transloco"
              [error]="referenceError()"
            >
              <input
                appInput
                type="text"
                autocomplete="off"
                autocapitalize="characters"
                [placeholder]="'home.regret.referencePlaceholder' | transloco"
                [formField]="regretForm.reference"
              />
            </app-field>

            <app-field
              [label]="'home.regret.emailLabel' | transloco"
              [required]="true"
              [error]="emailError()"
            >
              <input
                appInput
                type="email"
                autocomplete="email"
                inputmode="email"
                [placeholder]="'home.regret.emailPlaceholder' | transloco"
                [formField]="regretForm.email"
              />
            </app-field>

            <app-button
              type="submit"
              variant="primary"
              [fullWidth]="true"
              [busy]="submitting()"
            >
              {{ (submitting() ? 'home.regret.submitting' : 'home.regret.submit') | transloco }}
            </app-button>
          </form>
        }
      </div>
    </section>
  `,
})
export class RegretPageComponent {
  private readonly api = inject(Api);
  private readonly transloco = inject(TranslocoService);
  private readonly locale = inject(LocaleService);

  protected readonly submitting = signal(false);
  protected readonly attempted = signal(false);
  protected readonly submitted = signal(false);
  protected readonly serverError = signal<ServerErrorState | null>(null);

  protected readonly model = signal({
    reference: '',
    email: '',
  });

  protected readonly regretForm = form(
    this.model,
    (path) => {
      required(path.reference);
      validate(path.reference, ({ value }) => {
        if (value().trim().length === 0) {
          return { kind: 'required' };
        }
        return undefined;
      });
      maxLength(path.reference, MAX_REFERENCE_LENGTH);
      required(path.email);
      emailRule(path.email);
      maxLength(path.email, MAX_EMAIL_LENGTH);
    },
    {
      submission: {
        action: async () => {
          this.attempted.set(true);
          if (this.submitting()) {
            return;
          }

          this.serverError.set(null);
          this.submitting.set(true);

          try {
            const { reference, email } = this.model();
            await this.api.invoke(resendBookingLink, {
              body: {
                reference: reference.trim().toUpperCase(),
                email: email.trim(),
              },
            });
            this.submitted.set(true);
          } catch (error: unknown) {
            this.serverError.set(toServerErrorState(error));
          } finally {
            this.submitting.set(false);
          }
        },
        onInvalid: () => {
          this.attempted.set(true);
        },
      },
    },
  );

  protected readonly bannerMessage = computed(() =>
    resolveServerErrorMessage(this.serverError(), this.transloco, this.locale.lang()),
  );

  protected readonly referenceError = computed(() => {
    const lang = this.locale.lang();
    const field = this.regretForm.reference();
    if (field.touched() || this.attempted()) {
      const kind = firstFieldErrorKind(field.errors());
      if (kind === 'required') {
        return this.transloco.translate('home.regret.validation.referenceRequired', {}, lang);
      }
      if (kind === 'maxLength') {
        return this.transloco.translate('home.regret.validation.referenceMaxLength', {}, lang);
      }
    }
    return resolveFieldErrorCode(
      this.serverError()?.fieldErrors['reference'],
      'reference',
      this.transloco,
      lang,
    );
  });

  protected readonly emailError = computed(() => {
    const lang = this.locale.lang();
    const field = this.regretForm.email();
    if (field.touched() || this.attempted()) {
      const kind = firstFieldErrorKind(field.errors());
      if (kind === 'required') {
        return this.transloco.translate('home.regret.validation.emailRequired', {}, lang);
      }
      if (kind === 'email') {
        return this.transloco.translate('home.regret.validation.emailInvalid', {}, lang);
      }
      if (kind === 'maxLength') {
        return this.transloco.translate('home.regret.validation.emailMaxLength', {}, lang);
      }
    }
    const code = this.serverError()?.fieldErrors['email'];
    if (code) {
      const normalized = code.toLowerCase();
      return normalized.includes('blank') || normalized.includes('null') || normalized.includes('empty')
        ? this.transloco.translate('home.regret.validation.emailRequired', {}, lang)
        : this.transloco.translate('home.regret.validation.emailInvalid', {}, lang);
    }
    return '';
  });

  protected resetForm(): void {
    this.model.set({ reference: '', email: '' });
    this.attempted.set(false);
    this.serverError.set(null);
    this.submitted.set(false);
  }
}
