import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { SessionService } from '../session/session.service';

export const authGuard: CanActivateFn = async (_route, state) => {
  const session = inject(SessionService);
  const router = inject(Router);

  await session.ensureLoaded();

  if (session.authenticated()) {
    return true;
  }

  return router.createUrlTree(['/ingresar'], {
    queryParams: { returnUrl: state.url },
  });
};
