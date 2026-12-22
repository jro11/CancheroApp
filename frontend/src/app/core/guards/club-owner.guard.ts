import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../session/session.service';
import { resolveClubIdParam } from './club-member.guard';

export const clubOwnerGuard: CanActivateFn = async (route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  await session.ensureLoaded();

  if (!session.authenticated()) {
    return router.createUrlTree(['/ingresar'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const clubId = resolveClubIdParam(route);
  if (clubId && session.isOwner(clubId)) {
    return true;
  }

  if (clubId && session.isMember(clubId)) {
    return router.createUrlTree(['/admin', clubId, 'agenda']);
  }

  return router.createUrlTree(['/']);
};
