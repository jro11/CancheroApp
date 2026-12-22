import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../session/session.service';

export function resolveClubIdParam(route: ActivatedRouteSnapshot): string | null {
  let current: ActivatedRouteSnapshot | null = route;
  while (current) {
    const clubId = current.paramMap.get('clubId');
    if (clubId) {
      return clubId;
    }
    current = current.parent;
  }
  return null;
}

export const clubMemberGuard: CanActivateFn = async (route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  await session.ensureLoaded();

  if (!session.authenticated()) {
    return router.createUrlTree(['/ingresar'], {
      queryParams: { returnUrl: state.url },
    });
  }

  const clubId = resolveClubIdParam(route);
  if (clubId && session.isMember(clubId)) {
    return true;
  }

  return session.memberships().length > 0
    ? router.createUrlTree(['/admin'])
    : router.createUrlTree(['/']);
};
