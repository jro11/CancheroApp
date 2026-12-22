import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const DEMO_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('demo')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: 'demo:title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'demo.heading' },
      },
    ],
  },
];
