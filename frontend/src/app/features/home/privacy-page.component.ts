import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';

/**
 * DRAFT LEGAL COPY FOR OWNER REVIEW.
 * Review and replace the privacy policy text and contact email with counsel-approved copy
 * before operating with real payments or public users.
 */
@Component({
  selector: 'app-privacy-page',
  imports: [TranslocoPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article class="court-container py-10 break-words min-[700px]:py-14">
      <div class="mx-auto max-w-[44rem]">
        <h1 class="text-title text-ink">{{ 'home.privacy.heading' | transloco }}</h1>
        <p class="mt-2 text-small text-muted">{{ 'home.privacy.updated' | transloco }}</p>

        <p
          class="mt-6 border-l-[3px] border-warn bg-held px-4 py-3 text-small font-semibold text-warn"
        >
          {{ 'home.privacy.draftNotice' | transloco }}
        </p>

        <div class="mt-8 flex flex-col gap-6 border-t-[3px] border-ink pt-6">
          <section>
            <h2 class="text-lead text-ink">{{ 'home.privacy.sections.dataTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.privacy.sections.dataBody' | transloco: { appName: ('app.name' | transloco) } }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">{{ 'home.privacy.sections.useTitle' | transloco }}</h2>
            <p class="mt-2 text-body text-ink">{{ 'home.privacy.sections.useBody' | transloco }}</p>
          </section>

          <section>
            <h2 class="text-lead text-ink">
              {{ 'home.privacy.sections.sharingTitle' | transloco }}
            </h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.privacy.sections.sharingBody' | transloco }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">
              {{ 'home.privacy.sections.retentionTitle' | transloco }}
            </h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.privacy.sections.retentionBody' | transloco }}
            </p>
          </section>

          <section>
            <h2 class="text-lead text-ink">
              {{ 'home.privacy.sections.rightsTitle' | transloco }}
            </h2>
            <p class="mt-2 text-body text-ink">
              {{ 'home.privacy.sections.rightsBody' | transloco }}
            </p>
          </section>
        </div>
      </div>
    </article>
  `,
})
export class PrivacyPageComponent {}
