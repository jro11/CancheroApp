import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { HomePageComponent } from './home-page.component';
import { PrivacyPageComponent } from './privacy-page.component';
import { RegretPageComponent } from './regret-page.component';
import { TermsPageComponent } from './terms-page.component';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('home')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'home:title',
        component: HomePageComponent,
      },
      {
        path: 'legal/privacidad',
        title: 'home:privacy.title',
        component: PrivacyPageComponent,
      },
      {
        path: 'legal/terminos',
        title: 'home:terms.title',
        component: TermsPageComponent,
      },
      {
        path: 'arrepentimiento',
        title: 'home:regret.title',
        component: RegretPageComponent,
      },
    ],
  },
];
