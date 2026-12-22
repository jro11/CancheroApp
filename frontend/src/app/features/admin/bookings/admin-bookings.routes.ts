import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../../shared/ui/placeholder-page/placeholder-page.component';

export const ADMIN_BOOKINGS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('admin-bookings')],
    title: 'admin-bookings:title',
    component: PlaceholderPageComponent,
    data: { headingKey: 'admin-bookings.heading' },
  },
];
