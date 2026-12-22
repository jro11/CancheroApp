import { HttpContextToken, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { catchError, throwError } from 'rxjs';
import { SessionService } from '../session/session.service';
import { toApiError } from './api-error';

export const SKIP_ERROR_NORMALIZATION = new HttpContextToken<boolean>(() => false);

export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  if (req.context.get(SKIP_ERROR_NORMALIZATION) || req.url.includes('/i18n/')) {
    return next(req);
  }

  const transloco = inject(TranslocoService);
  const session = inject(SessionService);

  return next(req).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      const apiError = toApiError(error, transloco);

      if (
        apiError.code === 'UNAUTHENTICATED' &&
        session.authenticated() &&
        !req.url.includes('/auth/login') &&
        !req.url.includes('/auth/session')
      ) {
        session.clear();
      }

      return throwError(() => apiError);
    }),
  );
};
