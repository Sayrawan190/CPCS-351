import { it, expect, vi } from 'vitest';
import { createApi } from './api';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

it('reads a successful typed response from the configured API endpoint', async () => {
  const payload = { status: 'ok', model_available: true };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(json(payload));
  await expect(createApi('/api/v1/', fetcher).health()).resolves.toEqual(
    payload,
  );
  expect(fetcher).toHaveBeenCalledWith('/api/v1/health', {
    signal: expect.any(AbortSignal),
  });
});

it('keeps structured field validation errors', async () => {
  const body = {
    code: 'validation_error',
    message: 'Invalid reading.',
    issues: [{ field: 'torque', code: 'greater_than_equal' }],
  };
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(json(body, 422));
  await expect(
    createApi('/api/v1', fetcher).predict({
      product_type: 'L',
      air_temperature: 300,
      process_temperature: 310,
      rotational_speed: 1500,
      torque: -1,
      tool_wear: 120,
    }),
  ).rejects.toMatchObject({ kind: 'validation', status: 422, body });
});

it('recognizes a degraded backend response', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(
      json({ status: 'degraded', model_available: false }, 503),
    );
  await expect(createApi('/api/v1', fetcher).health()).rejects.toMatchObject({
    kind: 'unavailable',
    status: 503,
  });
});

it('distinguishes transport failures from HTTP failures', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockRejectedValue(new TypeError('Disconnected'));
  await expect(createApi('/api/v1', fetcher).health()).rejects.toMatchObject({
    kind: 'network',
  });
});

it('times out a stalled fetch and can retry through the same client', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockImplementationOnce(
      (_url, init) =>
        new Promise((_resolve, reject) => {
          const signal = init?.signal;
          signal?.addEventListener('abort', () => reject(signal.reason), {
            once: true,
          });
        }),
    )
    .mockResolvedValueOnce(json({ status: 'ok', model_available: true }));
  const api = createApi('/api/v1', fetcher, 10);
  await expect(api.health()).rejects.toMatchObject({ kind: 'timeout' });
  await expect(api.health()).resolves.toMatchObject({ model_available: true });
});

it('maps the Vite proxy outage to unavailable', async () => {
  const fetcher = vi
    .fn<typeof fetch>()
    .mockResolvedValue(new Response(null, { status: 500 }));
  await expect(createApi('/api/v1', fetcher).health()).rejects.toMatchObject({
    kind: 'unavailable',
  });
});

it.each([
  () => json({ status: 'ok', model_available: 'yes' }),
  () =>
    new Response('<html></html>', { headers: { 'Content-Type': 'text/html' } }),
  () =>
    new Response('{broken', {
      headers: { 'Content-Type': 'application/json' },
    }),
])('rejects unexpected response bodies', async (response) => {
  const fetcher = vi.fn<typeof fetch>().mockResolvedValue(response());
  await expect(createApi('/api/v1', fetcher).health()).rejects.toMatchObject({
    kind: 'unexpected',
  });
});
