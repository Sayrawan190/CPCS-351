import type { components } from './api.generated';

export type ApiErrorBody = components['schemas']['ApiError'];
export type ApiErrorKind =
  'validation' | 'unavailable' | 'http' | 'network' | 'unexpected' | 'timeout';

export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    message: string,
    readonly status?: number,
    readonly body?: ApiErrorBody,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}
