import { Routes } from '@angular/router';
import { authGuard } from '../../core/guards/auth.guard';
import { clubMemberGuard } from '../../core/guards/club-member.guard';
import { clubOwnerGuard } from '../../core/guards/club-owner.guard';
import { AdminLayoutComponent } from '../../shared/layouts/admin-layout/admin-layout.component';
import { PlayerLayoutComponent } from '../../shared/layouts/player-layout/player-layout.component';
import { AdminClubSelectorComponent } from './admin-club-selector.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    canActivate: [authGuard],
    component: PlayerLayoutComponent,
    children: [
      {
        path: '',
        title: 'admin.chooseClubTitle',
        component: AdminClubSelectorComponent,
      },
    ],
  },
  {
    path: ':clubId',
    canActivate: [clubMemberGuard],
    component: AdminLayoutComponent,
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'agenda',
      },
      {
        path: 'agenda',
        loadChildren: () =>
          import('./agenda/admin-agenda.routes').then((m) => m.ADMIN_AGENDA_ROUTES),
      },
      {
        path: 'reservas',
        loadChildren: () =>
          import('./bookings/admin-bookings.routes').then((m) => m.ADMIN_BOOKINGS_ROUTES),
      },
      {
        path: 'turnos-fijos',
        loadChildren: () =>
          import('./series/admin-series.routes').then((m) => m.ADMIN_SERIES_ROUTES),
      },
      {
        path: 'estadisticas',
        canActivate: [clubOwnerGuard],
        loadChildren: () => import('./stats/admin-stats.routes').then((m) => m.ADMIN_STATS_ROUTES),
      },
      {
        path: 'configuracion',
        loadChildren: () =>
          import('./settings/admin-settings.routes').then((m) => m.ADMIN_SETTINGS_ROUTES),
      },
    ],
  },
];
