import { Routes } from '@angular/router';
import { provideTranslocoScope } from '@jsverse/transloco';
import { ClubListPageComponent } from './club-list-page.component';
import { ClubPageComponent } from './club-page.component';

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
        component: ClubPageComponent,
      },
    ],
  },
];
