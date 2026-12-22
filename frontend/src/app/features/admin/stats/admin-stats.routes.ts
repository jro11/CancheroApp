import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../../shared/ui/placeholder-page/placeholder-page.component';

export const ADMIN_STATS_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('admin-stats')],
    title: 'admin-stats:title',
    component: PlaceholderPageComponent,
    data: { headingKey: 'admin-stats.heading' },
  },
];
