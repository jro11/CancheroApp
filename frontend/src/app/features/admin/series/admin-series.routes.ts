import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../../shared/ui/placeholder-page/placeholder-page.component';

export const ADMIN_SERIES_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('admin-series')],
    title: 'admin-series:title',
    component: PlaceholderPageComponent,
    data: { headingKey: 'admin-series.heading' },
  },
];
