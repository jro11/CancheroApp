import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoPipe } from '@jsverse/transloco';

/**
 * DRAFT LEGAL COPY FOR OWNER REVIEW.
 * Review and replace the terms of use with counsel-approved copy before operating with real
 * payments or public users, including Argentine Disposición 954/2025 applicability.
 */
@Component({
  selector: 'app-terms-page',
  imports: [RouterLink, TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="court-container py-10 break-words min-[700px]:py-14">
      <div class="mx-auto max-w-[44rem]">
        <h1 class="text-title text-ink">{{ 'home.terms.heading' | transloco }}</h1>
        <p class="mt-2 text-small text-muted">{{ 'home.terms.updated' | transloco }}</p>

        <p
          class="mt-6 border-l-[3px] border-warn bg-held px-4 py-3 text-small font-semibold text-warn"
        >
          {{ 'home.terms.draftNotice' | transloco }}
        </p>

        <div class="mt-8 flex flex-col gap-6 border-t-[3px] border-ink pt-6">
          <section>
            <h2 class="text-lead text-ink">
              {{ 'home.terms.sections.serviceTitle' | transloco: { appName: ('app.name' | transloco) } }}
            </h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.terms.sections.serviceBody' | transloco: { appName: ('app.name' | transloco) } }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">{{ 'home.terms.sections.paymentTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.terms.sections.paymentBody' | transloco }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">{{ 'home.terms.sections.cancelTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.terms.sections.cancelBody' | transloco }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">{{ 'home.terms.sections.regretTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.terms.sections.regretBody' | transloco }}
            </p>
            <p class="mt-3">
              <a
                routerLink="/arrepentimiento"
                class="text-body font-bold text-court underline decoration-2 underline-offset-4 hover:text-court-strong"
              >
                {{ 'home.terms.sections.regretLink' | transloco }}
              </a>
            </p>
          </section>
        </div>
      </div>
    </article>
  `,
})
export class TermsPageComponent {}
