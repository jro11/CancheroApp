import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { DevUiComponent } from './dev-ui.component';

export const DEV_UI_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('dev-ui')],
    title: 'dev-ui:title',
    component: DevUiComponent,
  },
];
