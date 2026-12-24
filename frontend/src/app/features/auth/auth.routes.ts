import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { ForgotPasswordPageComponent } from './forgot-password-page.component';
import { LoginPageComponent } from './login-page.component';
import { RegisterPageComponent } from './register-page.component';
import { ResetPasswordPageComponent } from './reset-password-page.component';
import { VerifyEmailPageComponent } from './verify-email-page.component';

export const AUTH_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('auth')],
    children: [
      {
        path: 'ingresar',
        title: 'auth:login.title',
        component: LoginPageComponent,
      },
      {
        path: 'crear-cuenta',
        title: 'auth:register.title',
        component: RegisterPageComponent,
      },
      {
        path: 'recuperar-clave',
        title: 'auth:forgotPassword.title',
        component: ForgotPasswordPageComponent,
      },
      {
        path: 'restablecer-clave',
        title: 'auth:resetPassword.title',
        component: ResetPasswordPageComponent,
      },
      {
        path: 'verificar-email',
        title: 'auth:verifyEmail.title',
        component: VerifyEmailPageComponent,
      },
    ],
  },
];
