import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const DEV_CHECKOUT_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('dev-checkout')],
    children: [
      {
        path: ':orderId',
        title: 'dev-checkout:title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'dev-checkout.heading' },
      },
    ],
  },
];
