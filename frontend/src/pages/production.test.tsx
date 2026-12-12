// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AppearanceProvider } from '../app/AppearanceProvider';
import { routes } from '../app/router';
import { decimal, percent } from '../features/science/data';
import science from '../features/science/holdout.generated.json';
import { api } from '../services/api';
import type { components } from '../types/api.generated';
import { ApiError } from '../types/errors';

type Schemas = components['schemas'];
const published = readFileSync(
  '../results/metrics/final_holdout_metrics.csv',
  'utf8',
)
  .trim()
  .split(/\r?\n/u);
const headings = (published[0] ?? '').split(',');
const holdout = published
  .slice(1)
  .map(
    (row) =>
      Object.fromEntries(
        row
          .split(',')
          .map((value, index) => [
            headings[index],
            index === 0 ? value : Number(value),
          ]),
      ) as Schemas['HoldoutResult'],
  );

// Example response recorded in the API contract from real inference.
const inference: Schemas['PredictionResponse'] = {
  predicted_class: 0,
  failure_score: 0.0007028381908786118,
  decision_threshold: 0.22,
  temperature_difference_k: 10,
  mechanical_power_w: 6283.185307179587,
  input_range_warnings: [],
};

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;
Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  vi.spyOn(api, 'metrics').mockResolvedValue({
    partition: 'internal_holdout',
    results: holdout,
  });
  vi.spyOn(api, 'dataInsights').mockResolvedValue({
    checks: {
      rows: 10000,
      columns: 14,
      missing_cells: 0,
      duplicate_full_rows: 0,
      duplicate_candidate_input_rows: 0,
    },
    target_distribution: [
      { label: 0, records: 9661, share: 0.9661 },
      { label: 1, records: 339, share: 0.0339 },
    ],
    failure_by_type: [
      {
        product_type: 'L',
        records: 6000,
        failures: 235,
        failure_rate: 235 / 6000,
      },
    ],
  });
  vi.spyOn(api, 'modelInfo').mockRejectedValue(
    new ApiError('unavailable', 'fixture'),
  );
});

afterEach(async () => {
  await act(() => root.unmount());
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  if (!router.state.initialized)
    await new Promise<void>((resolve) => {
      const stop = router.subscribe((state) => {
        if (state.initialized) {
          stop();
          resolve();
        }
      });
    });
  await act(async () => {
    root.render(
      <AppearanceProvider>
        <RouterProvider router={router} />
      </AppearanceProvider>,
    );
  });
  return router;
}

function control(label: string) {
  const result = [...host.querySelectorAll('button')].find(
    (button) => button.textContent === label,
  );
  if (!result) throw new Error('Missing button ' + label);
  return result;
}

it('links the home primary actions to live production routes', async () => {
  vi.spyOn(api, 'experiments').mockRejectedValue(new Error('fixture'));
  const router = await open('/');
  const link = [...host.querySelectorAll('main a')].find((anchor) =>
    anchor.textContent?.includes('Start prediction'),
  );
  expect(link?.getAttribute('href')).toBe('/prediction');
  expect(host.querySelector('.hero-secondary')?.getAttribute('href')).toBe(
    '/results',
  );
  await act(async () => {
    (link as HTMLAnchorElement).click();
    if (router.state.navigation.state === 'idle') return;
    await new Promise<void>((resolve) => {
      const stop = router.subscribe((state) => {
        if (state.navigation.state === 'idle') {
          stop();
          resolve();
        }
      });
    });
  });
  expect(router.state.location.pathname).toBe('/prediction');
});

it('renders verified holdout metrics, threshold comparisons and labelled confusion cells', async () => {
  await open('/results');
  const content = host.querySelector('main')?.textContent;
  for (const text of [
    '98.65%',
    '69.23%',
    '53.85%',
    '0.965',
    'Actual / predicted',
    'True negatives',
    'False positives',
    'False negatives',
    'True positives',
    '1,946',
    '0.50',
    'Threshold comparison',
  ]) {
    expect(content).toContain(text);
  }
  expect(percent(0.642857)).toBe('64.29%');
  expect(decimal(0.7504)).toBe('0.750');
  expect(science.roc[0]).toEqual({ x: 0, y: 0 });
  expect(science.roc.at(-1)).toEqual({ x: 1, y: 1 });
});

it('loads an Arabic dark page and labels an incomplete holdout as unavailable', async () => {
  localStorage.setItem('predictai.language', 'ar');
  localStorage.setItem('predictai.theme', 'dark');
  vi.mocked(api.metrics).mockResolvedValue({
    partition: 'internal_holdout',
    results: [],
  });
  await open('/results');
  expect(document.documentElement.dir).toBe('rtl');
  expect(document.documentElement.dataset.theme).toBe('dark');
  expect(host.querySelector('h1')?.textContent).toContain('النتائج');
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(
    'غير متاحة',
  );
});

it('shows loading and a retryable failure from the results endpoint', async () => {
  let fail!: (error: Error) => void;
  vi.mocked(api.metrics).mockImplementation(
    () =>
      new Promise((_resolve, reject) => {
        fail = reject;
      }),
  );
  await open('/results');
  expect(host.querySelector('main [role="status"]')?.textContent).toContain(
    'Loading',
  );
  await act(() => fail(new ApiError('network', 'fixture')));
  expect(host.querySelector('[role="alert"]')?.textContent).toContain(
    'Could not connect',
  );
  vi.mocked(api.metrics).mockResolvedValue({
    partition: 'internal_holdout',
    results: holdout,
  });
  await act(() => control('Try again').click());
  expect(host.textContent).toContain('Confusion matrix');
});

it('validates blank readings and sends exactly the six preset readings only on submit', async () => {
  const predict = vi.spyOn(api, 'predict').mockResolvedValue(inference);
  await open('/prediction');
  await act(() => control('Run prediction').click());
  expect(host.querySelectorAll('[aria-invalid="true"]')).toHaveLength(6);
  expect(predict).not.toHaveBeenCalled();
  await act(() => control('Typical').click());
  expect(predict).not.toHaveBeenCalled();
  await act(() => control('Run prediction').click());
  expect(predict).toHaveBeenCalledWith(
    {
      product_type: 'L',
      air_temperature: 300,
      process_temperature: 310,
      rotational_speed: 1500,
      torque: 40,
      tool_wear: 120,
    },
    expect.any(AbortSignal),
  );
  expect(host.textContent).toContain('No failure predicted');
  expect(host.querySelector('meter')?.getAttribute('value')).toBe(
    String(inference.failure_score),
  );
  expect(host.textContent).toContain('0.22');
  expect(host.textContent).toContain('6,283.2 W');
  await act(() => control('Reset').click());
  expect(host.textContent).toContain('No prediction yet');
});

it('surfaces unavailable inference without showing a fabricated result', async () => {
  vi.spyOn(api, 'predict').mockRejectedValue(
    new ApiError('unavailable', 'fixture'),
  );
  await open('/prediction');
  await act(() => control('High tool wear').click());
  await act(() => control('Run prediction').click());
  expect(host.textContent).toContain('prediction service is unavailable');
  expect(host.querySelector('meter')).toBeNull();
});

it('deduplicates submits and ignores an older response after reset and resubmit', async () => {
  let finish!: (result: Schemas['PredictionResponse']) => void;
  const predict = vi
    .spyOn(api, 'predict')
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    )
    .mockResolvedValueOnce(inference);
  await open('/prediction');
  await act(() => control('Typical').click());
  const form = host.querySelector('form');
  await act(() => {
    form?.requestSubmit();
    form?.requestSubmit();
  });
  expect(predict).toHaveBeenCalledTimes(1);
  expect(host.querySelector('[role="status"]')?.textContent).toContain(
    'Running inference',
  );
  await act(() => control('Reset').click());
  expect(predict.mock.calls[0]?.[1]?.aborted).toBe(true);
  await act(() => control('Typical').click());
  await act(() => form?.requestSubmit());
  await act(() =>
    finish({ ...inference, predicted_class: 1, failure_score: 0.9 }),
  );
  expect(host.querySelector('meter')?.getAttribute('value')).toBe(
    String(inference.failure_score),
  );
  expect(host.textContent).toContain('No failure predicted');
  const torque = host.querySelector<HTMLInputElement>('[name="torque"]');
  await act(() =>
    torque?.dispatchEvent(new Event('change', { bubbles: true })),
  );
  await act(() => control('Reset').click());
  expect(host.querySelector('meter')).toBeNull();
});

it('retries after a timeout and preserves the result when language and theme change', async () => {
  const predict = vi
    .spyOn(api, 'predict')
    .mockRejectedValueOnce(new ApiError('timeout', 'fixture'))
    .mockResolvedValueOnce({
      ...inference,
      predicted_class: 1,
      failure_score: 0.22000518173981148,
      input_range_warnings: [
        'Tool wear [min] is outside the development range 0 to 253 min.',
      ],
    });
  await open('/prediction');
  await act(() => control('Typical').click());
  await act(() => control('Run prediction').click());
  expect(host.textContent).toContain('prediction timed out');
  await act(() => control('Try again').click());
  expect(host.textContent).toContain('0.22000518173981148');
  expect(
    host.querySelector<HTMLElement>('.score-marker')?.style.insetInlineStart,
  ).toBe('22%');
  await act(() =>
    host
      .querySelector<HTMLButtonElement>(
        'button[aria-label="Switch language to Arabic"]',
      )
      ?.click(),
  );
  const themeBefore = document.documentElement.dataset.theme;
  await act(() =>
    host
      .querySelector<HTMLButtonElement>('.shell-actions .ui-icon-button')
      ?.click(),
  );
  expect(document.documentElement.dataset.theme).not.toBe(themeBefore);
  expect(document.documentElement.dir).toBe('rtl');
  expect(host.textContent).toContain('عطل متوقّع');
  expect(host.textContent).toContain('تآكل الأداة خارج نطاق التطوير');
  expect(predict).toHaveBeenCalledTimes(2);
});

it('renders the selected development model, sensitivity and dataset evidence', async () => {
  const development: Schemas['SelectedResult'] = {
    ap_rank: 1,
    model: 'random_forest',
    config_id: 'random_forest-engineered-unweighted-tune-08',
    features: 'engineered',
    weighted: false,
    hyperparameters: { n_estimators: 200 },
    successful_folds: 4,
    failed_folds: 0,
    accuracy_mean: 0.976375,
    balanced_accuracy_mean: 0.7299,
    average_precision_mean: 0.8449215660275926,
    average_precision_std: 0.0454452,
    failure_precision_mean: 0.986111,
    failure_recall_mean: 0.4600156,
    failure_f1_mean: 0.6145173,
    roc_auc_mean: 0.9730849,
    training_seconds_mean: 1.5044,
    inference_seconds_mean: 0.09557,
  };
  vi.spyOn(api, 'experiments').mockResolvedValue({
    selected: [development],
    baseline: [],
    selection_metric: 'mean_fold_average_precision',
    successful_fits: 167,
    failed_fits: 0,
  });
  await open('/experiments');
  expect(host.querySelector('.selected-study')?.textContent).toContain('0.845');
  expect(host.textContent).toContain('Validation sensitivity');
  expect(host.textContent).toContain('9,661');
});

it('renders the about dataset, methodology, and architecture', async () => {
  await open('/about');
  expect(host.textContent).toContain('10,000');
  expect(host.querySelectorAll('.methodology li')).toHaveLength(7);
  expect(host.querySelectorAll('.architecture-flow li')).toHaveLength(4);
  expect(
    host.querySelector('a[href="https://doi.org/10.24432/C5HS5C"]'),
  ).toBeTruthy();
});
