import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { PlaceholderPageComponent } from '../../shared/ui/placeholder-page/placeholder-page.component';
import { ClubListPageComponent } from './club-list-page.component';

export const CLUB_ROUTES: Routes = [
  {
    path: '',
    providers: [provideTranslocoScope('club')],
    children: [
      {
        path: 'clubes',
        title: 'club:list.title',
        component: ClubListPageComponent,
      },
      {
        path: 'c/:slug',
        title: 'club:detail.title',
        component: PlaceholderPageComponent,
        data: { headingKey: 'club.detail.heading' },
      },
    ],
  },
];
