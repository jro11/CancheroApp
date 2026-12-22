import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const HOME_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('home')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'home:title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'home.heading' },
      },
      {
        path: 'legal/privacidad',
        title: 'home:privacy.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'home.privacy.heading' },
      },
      {
        path: 'legal/terminos',
        title: 'home:terms.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'home.terms.heading' },
      },
      {
        path: 'arrepentimiento',
        title: 'home:regret.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'home.regret.heading' },
      },
    ],
  },
];
