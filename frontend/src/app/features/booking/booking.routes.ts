import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const BOOKING_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('booking')],
    children: [
      {
        path: 'reservar',
        title: 'booking:checkout.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'booking.checkout.heading' },
      },
      {
        path: 'reserva/:reference/estado',
        title: 'booking:status.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'booking.status.heading' },
      },
      {
        path: 'reserva/:reference',
        title: 'booking:detail.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'booking.detail.heading' },
      },
    ],
  },
];
