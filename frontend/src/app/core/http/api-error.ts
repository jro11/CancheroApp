import { HttpErrorResponse } from '@angular/common/http';
import { TranslocoService } from '@jsverse/transloco';
import { ErrorCode } from '../../api/models/error-code';
import { FieldError } from '../../api/models/field-error';
import { Problem } from '../../api/models/problem';
import { SlotRef } from '../../api/models/slot-ref';

export type ApiErrorCode = ErrorCode | 'NETWORK_ERROR';

export class ApiError extends Error {
  readonly status: number;
  readonly code: ApiErrorCode;
  readonly problem: Problem | null;
  readonly fieldErrors: readonly FieldError[];
  readonly conflicts: readonly SlotRef[];
  readonly messageKey: string;

  constructor(params: {
    status: number;
    code: ApiErrorCode;
    message: string;
    messageKey: string;
    problem: Problem | null;
    fieldErrors?: readonly FieldError[];
    conflicts?: readonly SlotRef[];
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.status = params.status;
    this.code = params.code;
    this.problem = params.problem;
    this.fieldErrors = params.fieldErrors ?? [];
    this.conflicts = params.conflicts ?? [];
    this.messageKey = params.messageKey;
  }
}

export function isApiError(value: unknown): value is ApiError {
  return value instanceof ApiError;
}

export function isProblem(value: unknown): value is Problem {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const candidate = value as Partial<Problem>;
  return typeof candidate.code === 'string' && typeof candidate.status === 'number';
}

function fallbackCodeForStatus(status: number): ApiErrorCode {
  switch (status) {
    case 0:
      return 'NETWORK_ERROR';
    case 400:
      return 'VALIDATION_FAILED';
    case 401:
      return 'UNAUTHENTICATED';
    case 403:
      return 'FORBIDDEN';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 429:
      return 'RATE_LIMITED';
    default:
      return 'INTERNAL_ERROR';
  }
}

function parseProblem(raw: unknown): Problem | null {
  if (isProblem(raw)) {
    return raw;
  }
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(trimmed);
    return isProblem(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function toApiError(error: HttpErrorResponse, transloco: TranslocoService): ApiError {
  if (error.status === 0) {
    const messageKey = 'errors.network';
    const message = transloco.translate(messageKey);
    return new ApiError({
      status: 0,
      code: 'NETWORK_ERROR',
      message: message || messageKey,
      messageKey,
      problem: null,
    });
  }

  const problem = parseProblem(error.error);
  const code: ApiErrorCode = problem?.code ?? fallbackCodeForStatus(error.status);
  const messageKey = code === 'NETWORK_ERROR' ? 'errors.network' : `errors.${code}`;
  const translated =
    code === 'NETWORK_ERROR'
      ? transloco.translate('errors.network')
      : transloco.translate(code, {}, 'errors');

  return new ApiError({
    status: error.status,
    code,
    message: translated && translated !== code ? translated : messageKey,
    messageKey,
    problem,
    fieldErrors: problem?.errors ?? [],
    conflicts: problem?.conflicts ?? [],
  });
}
