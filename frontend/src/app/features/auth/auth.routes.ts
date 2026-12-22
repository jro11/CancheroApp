import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('auth')],
    children: [
      {
        path: 'ingresar',
        title: 'auth:login.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'auth.login.heading' },
      },
      {
        path: 'crear-cuenta',
        title: 'auth:register.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'auth.register.heading' },
      },
      {
        path: 'recuperar-clave',
        title: 'auth:forgotPassword.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'auth.forgotPassword.heading' },
      },
      {
        path: 'restablecer-clave',
        title: 'auth:resetPassword.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'auth.resetPassword.heading' },
      },
      {
        path: 'verificar-email',
        title: 'auth:verifyEmail.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'auth.verifyEmail.heading' },
      },
    ],
  },
];
