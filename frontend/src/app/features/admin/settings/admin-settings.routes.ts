import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { clubOwnerGuard } from '../../../core/guards/club-owner.guard';
import { PlaceholderPageComponent } from '../../../shared/ui/placeholder-page/placeholder-page.component';

export const ADMIN_SETTINGS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('admin-settings')],
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'club',
      },
      {
        path: 'club',
        title: 'admin-settings:club.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'admin-settings.club.heading' },
      },
      {
        path: 'canchas',
        title: 'admin-settings:courts.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'admin-settings.courts.heading' },
      },
      {
        path: 'horarios',
        title: 'admin-settings:hours.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'admin-settings.hours.heading' },
      },
      {
        path: 'precios',
        title: 'admin-settings:prices.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'admin-settings.prices.heading' },
      },
      {
        path: 'equipo',
        canActivate: [clubOwnerGuard],
        title: 'admin-settings:team.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'admin-settings.team.heading' },
      },
    ],
  },
];
