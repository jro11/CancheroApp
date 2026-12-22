import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { devOnlyGuard } from './core/guards/dev-only.guard';
import { NotFoundComponent } from './shared/layouts/not-found/not-found.component';
import { PlayerLayoutComponent } from './shared/layouts/player-layout/player-layout.component';

export const routes: Routes = [
  {
    path: 'admin',
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    component: PlayerLayoutComponent,
    children: [
      {
        path: 'dev/ui',
        canMatch: [devOnlyGuard],
        loadChildren: () => import('./features/dev-ui/dev-ui.routes').then((m) => m.DEV_UI_ROUTES),
      },
      {
        path: 'dev/checkout',
        loadChildren: () =>
          import('./features/dev-checkout/dev-checkout.routes').then((m) => m.DEV_CHECKOUT_ROUTES),
      },
      {
        path: 'demo',
        loadChildren: () => import('./features/demo/demo.routes').then((m) => m.DEMO_ROUTES),
      },
      {
        path: 'mi-cuenta',
        canActivate: [authGuard],
        loadChildren: () =>
          import('./features/account/account.routes').then((m) => m.ACCOUNT_ROUTES),
      },
      {
        path: '',
        loadChildren: () => import('./features/club/club.routes').then((m) => m.CLUB_ROUTES),
      },
      {
        path: '',
        loadChildren: () =>
          import('./features/booking/booking.routes').then((m) => m.BOOKING_ROUTES),
      },
      {
        path: '',
        loadChildren: () => import('./features/auth/auth.routes').then((m) => m.AUTH_ROUTES),
      },
      {
        path: '',
        loadChildren: () => import('./features/home/home.routes').then((m) => m.HOME_ROUTES),
      },
      {
        path: '**',
        title: 'notFound.title',
        component: NotFoundComponent,
      },
    ],
  },
];
