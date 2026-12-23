import { HttpErrorResponse, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Injectable } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  provideTransloco,
  Translation,
  TranslocoLoader,
  TranslocoService,
} from '@jsverse/transloco';
import { firstValueFrom, Observable, of } from 'rxjs';
import commonEs from '../../../../public/i18n/common/es.json';
import errorsEs from '../../../../public/i18n/errors/es.json';
import { Api } from '../../api/api';
import { provideApiConfiguration } from '../../api/api-configuration';
import { verifyEmail } from '../../api/fn/auth/verify-email';
import { ApiError, isApiError, toApiError } from './api-error';
import { apiErrorInterceptor } from './api-error.interceptor';

@Injectable()
class ErrorsI18nLoader implements TranslocoLoader {
  getTranslation(path: string): Observable<Translation> {
    if (path === 'errors/es') {
      return of(errorsEs as unknown as Translation);
    }
    return of(commonEs as unknown as Translation);
  }
}

describe('api-error', () => {
  let transloco: TranslocoService;
  let httpMock: HttpTestingController;
  let api: Api;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([apiErrorInterceptor])),
        provideHttpClientTesting(),
        provideApiConfiguration('/api/v1'),
        provideTransloco({
          config: {
            availableLangs: ['es'],
            defaultLang: 'es',
          },
          loader: ErrorsI18nLoader,
        }),
      ],
    }).compileComponents();

    transloco = TestBed.inject(TranslocoService);
    await firstValueFrom(transloco.load('es'));
    await firstValueFrom(transloco.load('errors/es'));
    httpMock = TestBed.inject(HttpTestingController);
    api = TestBed.inject(Api);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('parses TOKEN_INVALID and VALIDATION_FAILED with fieldErrors arriving as JSON text', () => {
    const tokenRes = new HttpErrorResponse({
      status: 422,
      error: JSON.stringify({ code: 'TOKEN_INVALID', status: 422 }),
    });
    const tokenErr = toApiError(tokenRes, transloco);
    expect(tokenErr.code).toBe('TOKEN_INVALID');
    expect(tokenErr.problem?.code).toBe('TOKEN_INVALID');
    expect(tokenErr.message).toBe(errorsEs.TOKEN_INVALID);

    const validationRes = new HttpErrorResponse({
      status: 400,
      error: JSON.stringify({
        code: 'VALIDATION_FAILED',
        status: 400,
        errors: [{ field: 'email', code: 'Email' }],
      }),
    });
    const validationErr = toApiError(validationRes, transloco);
    expect(validationErr.code).toBe('VALIDATION_FAILED');
    expect(validationErr.fieldErrors).toEqual([{ field: 'email', code: 'Email' }]);
  });

  it('parses TOKEN_INVALID and VALIDATION_FAILED with fieldErrors arriving as an object', () => {
    const tokenRes = new HttpErrorResponse({
      status: 422,
      error: { code: 'TOKEN_INVALID', status: 422 },
    });
    const tokenErr = toApiError(tokenRes, transloco);
    expect(tokenErr.code).toBe('TOKEN_INVALID');
    expect(tokenErr.problem?.code).toBe('TOKEN_INVALID');

    const validationRes = new HttpErrorResponse({
      status: 400,
      error: {
        code: 'VALIDATION_FAILED',
        status: 400,
        errors: [{ field: 'password', code: 'Size' }],
      },
    });
    const validationErr = toApiError(validationRes, transloco);
    expect(validationErr.code).toBe('VALIDATION_FAILED');
    expect(validationErr.fieldErrors).toEqual([{ field: 'password', code: 'Size' }]);
  });

  it('falls back by status without throwing for invalid JSON, empty text, HTML proxy pages, and non-Problem JSON', () => {
    const emptyErr = toApiError(new HttpErrorResponse({ status: 429, error: '' }), transloco);
    expect(emptyErr.code).toBe('RATE_LIMITED');
    expect(emptyErr.problem).toBeNull();

    const htmlErr = toApiError(
      new HttpErrorResponse({ status: 502, error: '<html><body>502 Bad Gateway</body></html>' }),
      transloco,
    );
    expect(htmlErr.code).toBe('INTERNAL_ERROR');
    expect(htmlErr.problem).toBeNull();

    const invalidJsonErr = toApiError(
      new HttpErrorResponse({ status: 400, error: '{not-json' }),
      transloco,
    );
    expect(invalidJsonErr.code).toBe('VALIDATION_FAILED');
    expect(invalidJsonErr.problem).toBeNull();

    const nonProblemJsonErr = toApiError(
      new HttpErrorResponse({ status: 403, error: JSON.stringify({ hello: 'world' }) }),
      transloco,
    );
    expect(nonProblemJsonErr.code).toBe('FORBIDDEN');
    expect(nonProblemJsonErr.problem).toBeNull();
  });

  it('normalizes a JSON string problem body through HttpClient + apiErrorInterceptor on a generated 204 operation', async () => {
    const pending = api.invoke(verifyEmail, { body: { token: 'expired-token-1234567890123456' } });

    const req = httpMock.expectOne('/api/v1/auth/verify-email');
    expect(req.request.responseType).toBe('text');
    req.flush(JSON.stringify({ code: 'TOKEN_INVALID', status: 422 }), {
      status: 422,
      statusText: 'Unprocessable Entity',
    });

    let caught: unknown;
    try {
      await pending;
    } catch (err) {
      caught = err;
    }

    expect(isApiError(caught)).toBe(true);
    const apiError = caught as ApiError;
    expect(apiError.code).toBe('TOKEN_INVALID');
    expect(apiError.status).toBe(422);
    expect(apiError.message).toBe(errorsEs.TOKEN_INVALID);
  });
});
