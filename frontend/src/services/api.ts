import Ajv2020 from 'ajv/dist/2020.js';
import schema from '../types/openapi.json';
import { ApiError } from '../types/errors';
import type { components } from '../types/api.generated';

type Schemas = components['schemas'];
type SchemaName = keyof Schemas;

const validator = new Ajv2020({ strict: false });
const schemaId = 'urn:predictai:api:v1';
validator.addSchema({ components: schema.components }, schemaId);

function isSchema<T extends SchemaName>(
  value: unknown,
  name: T,
): value is Schemas[T] {
  const check = validator.getSchema<Schemas[T]>(
    schemaId + '#/components/schemas/' + name,
  );
  return check?.(value) === true;
}

export function createApi(
  baseUrl: string,
  fetcher: typeof fetch = fetch,
  timeoutMs = 10_000,
) {
  const base = baseUrl.replace(/\/+$/, '');

  async function request<T extends SchemaName>(
    path: string,
    name: T,
    init?: RequestInit,
  ): Promise<Schemas[T]> {
    const deadline = AbortSignal.timeout(timeoutMs);
    const signal = init?.signal
      ? AbortSignal.any([init.signal, deadline])
      : deadline;
    let response: Response;
    let body: unknown;
    try {
      response = await fetcher(base + path, { ...init, signal });
      if (response.headers.get('content-type')?.includes('application/json')) {
        try {
          body = await response.json();
        } catch (failure) {
          if (!(failure instanceof SyntaxError)) throw failure;
        }
      }
      signal.throwIfAborted();
    } catch {
      if (deadline.aborted && signal.reason === deadline.reason) {
        throw new ApiError('timeout', 'The PredictAI request timed out.');
      }
      throw new ApiError('network', 'Could not connect to the PredictAI API.');
    }

    if (
      [502, 503, 504].includes(response.status) ||
      (response.status === 500 && body === undefined)
    ) {
      throw new ApiError(
        'unavailable',
        'The PredictAI service or a required artifact is unavailable.',
        response.status,
        isSchema(body, 'ApiError') ? body : undefined,
      );
    }
    if (!response.ok) {
      if (!isSchema(body, 'ApiError')) {
        throw new ApiError(
          'unexpected',
          'The API returned an unexpected error response.',
          response.status,
        );
      }
      throw new ApiError(
        response.status === 422 ? 'validation' : 'http',
        body.message,
        response.status,
        body,
      );
    }
    if (!isSchema(body, name)) {
      throw new ApiError(
        'unexpected',
        'The API response did not match the published contract.',
        response.status,
      );
    }
    return body;
  }

  return {
    health: () => request('/health', 'HealthResponse'),
    modelInfo: (signal?: AbortSignal) =>
      request('/model/info', 'ModelInfo', { signal }),
    predict: (input: Schemas['PredictionRequest'], signal?: AbortSignal) =>
      request('/predict', 'PredictionResponse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
        signal,
      }),
    metrics: () => request('/metrics', 'MetricsResponse'),
    experiments: () => request('/experiments', 'ExperimentResponse'),
    dataInsights: () => request('/data-insights', 'DataInsights'),
  };
}

export const api = createApi(import.meta.env.VITE_API_BASE_URL || '/api/v1');
