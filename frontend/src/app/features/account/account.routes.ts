import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const ACCOUNT_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('account')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'reservas',
      },
      {
        path: 'reservas',
        title: 'account:bookings.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'account.bookings.heading' },
      },
      {
        path: 'favoritos',
        title: 'account:favorites.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'account.favorites.heading' },
      },
      {
        path: 'alertas',
        title: 'account:alerts.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'account.alerts.heading' },
      },
      {
        path: 'perfil',
        title: 'account:profile.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'account.profile.heading' },
      },
    ],
  },
];
