import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../../shared/ui/placeholder-page/placeholder-page.component';

export const ADMIN_AGENDA_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('admin-agenda')],
    title: 'admin-agenda:title',
    component: PlaceholderPageComponent,
    data: { headingKey: 'admin-agenda.heading' },
  },
];
