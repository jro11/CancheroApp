import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { DevCheckoutPageComponent } from './dev-checkout-page.component';

export const DEV_CHECKOUT_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('dev-checkout')],
    children: [
      {
        path: ':orderId',
        title: 'dev-checkout:title',
        component: DevCheckoutPageComponent,
      },
    ],
  },
];
