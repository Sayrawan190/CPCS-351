import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { components } from '../src/types/api.generated';

const evidence = resolve(
  '../qa-evidence/screenshots',
  process.env.PREDICTAI_QA_URL ? 'production' : 'development',
);
const pages = [
  ['/', 'Intelligent Industrial Maintenance', 'Home'],
  ['/prediction', 'Prediction', 'Prediction'],
  ['/results', 'Results & Analysis', 'Results & Analysis'],
  ['/experiments', 'Experiments', 'Experiments'],
  ['/about', 'About', 'About'],
] as const;
const api = '/api/v1/predict';
const readings = [
  {
    product_type: 'L',
    air_temperature: 300,
    process_temperature: 310,
    rotational_speed: 1500,
    torque: 40,
    tool_wear: 120,
  },
  {
    product_type: 'M',
    air_temperature: 301,
    process_temperature: 310,
    rotational_speed: 1550,
    torque: 48,
    tool_wear: 230,
  },
  {
    product_type: 'H',
    air_temperature: 306,
    process_temperature: 314,
    rotational_speed: 1100,
    torque: 78,
    tool_wear: 260,
  },
] as const;

async function screenshot(page: Page, name: string) {
  await page.screenshot({
    path: resolve(evidence, name + '.png'),
    fullPage: true,
    animations: 'disabled',
  });
}

async function preset(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).click();
}

async function predict(
  page: Page,
): Promise<components['schemas']['PredictionResponse']> {
  const response = page.waitForResponse(
    (response) =>
      response.url().endsWith(api) && response.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Run prediction' }).click();
  const result = await response;
  expect(result.status()).toBe(200);
  return result.json();
}

test('all direct routes, sidebar links, primary action, history, assets and not-found', async ({
  page,
}) => {
  const issues: string[] = [];
  page.on('pageerror', (error) => issues.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') issues.push(message.text());
  });
  page.on('requestfailed', (request) => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED')
      issues.push(request.url());
  });
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (/^https?:$/.test(url.protocol) && url.hostname !== '127.0.0.1') {
      issues.push('Unexpected external request: ' + url.href);
    }
  });
  page.on('response', (response) => {
    if (response.status() >= 400) issues.push(response.url());
  });
  for (const [path, heading, label] of pages) {
    const document = await page.goto(path);
    expect(document?.status()).toBe(200);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
    await expect(
      page
        .getByRole('link', { name: label, exact: true })
        .and(page.locator('[aria-current=page]')),
    ).toBeVisible();
    if (path === '/') {
      await expect
        .poll(() =>
          page
            .locator('.industrial-hero img')
            .evaluate((image: HTMLImageElement) => image.naturalWidth),
        )
        .toBeGreaterThan(0);
      await expect(page.locator('.industrial-hero img')).toHaveAttribute(
        'alt',
        '',
      );
    }
    if (path === '/results' || path === '/experiments') {
      await expect(page.locator('.plot svg').first()).toBeVisible();
    }
    await screenshot(page, 'desktop-' + label.toLowerCase().split(' ')[0]);
  }
  await page
    .getByRole('navigation')
    .getByRole('link', { name: 'Home', exact: true })
    .click();
  await page.locator('.industrial-hero a[href="/prediction"]').click();
  await expect(page).toHaveURL(/\/prediction$/);
  await page.goBack();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(pages[0][1]);
  await page.goForward();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Prediction',
  );
  await page.goto('/unknown-qa-page');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    /not found/i,
  );
  expect(issues).toEqual([]);
});

test('developer routes are available only from the development server', async ({
  page,
}, info) => {
  const production = new URL(info.project.use.baseURL ?? '').port === '4173';
  for (const [path, heading] of [
    ['/dev/components', /component/i],
    ['/dev/api', /API/i],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      production ? 'Page not found' : heading,
    );
  }
});

for (const [index, scenario] of [
  {
    id: 'a',
    preset: 'Typical',
    label: 'No failure predicted',
    score: 0.0007028382,
    formatted: '0.0007',
    difference: '10.0 K',
    power: '6,283.2 W',
    warnings: 0,
  },
  {
    id: 'b',
    preset: 'High tool wear',
    label: 'Failure predicted',
    score: 0.42274747,
    formatted: '0.4227',
    difference: '9.0 K',
    power: '7,791.1 W',
    warnings: 0,
  },
  {
    id: 'c',
    preset: 'Extreme conditions',
    label: 'Failure predicted',
    score: 0.7976222944,
    formatted: '0.7976',
    difference: '8.0 K',
    power: '8,985.0 W',
    warnings: 5,
  },
].entries()) {
  test('real model scenario ' + scenario.id.toUpperCase(), async ({ page }) => {
    await page.goto('/prediction');
    await preset(page, scenario.preset);
    const result = await predict(page);
    expect(result.failure_score).toBeCloseTo(scenario.score, 9);
    expect(result.decision_threshold).toBe(0.22);
    const panel = page.locator('.prediction-result');
    await expect(
      panel.getByText(scenario.label, { exact: true }),
    ).toBeVisible();
    await expect(
      panel.getByText(scenario.formatted, { exact: true }),
    ).toBeVisible();
    await expect(panel).toContainText(scenario.difference);
    await expect(panel).toContainText(scenario.power);
    await expect(
      panel.getByText('Frozen decision threshold 0.22'),
    ).toBeVisible();
    await expect(panel.locator('.score-marker')).toHaveAttribute(
      'style',
      /22%/,
    );
    await expect(panel.locator('li')).toHaveCount(scenario.warnings);
    for (const warning of result.input_range_warnings)
      await expect(panel.getByText(warning)).toBeVisible();
    for (const [name, value] of Object.entries(readings[index] ?? {})) {
      await expect(page.locator('form [name="' + name + '"]')).toHaveValue(
        String(value),
      );
    }
    await screenshot(page, 'scenario-' + scenario.id);
    await predict(page);
    await page.getByRole('button', { name: 'Reset', exact: true }).click();
    await expect(panel).toHaveCount(0);
    await expect(page.locator('input[name=torque]')).toHaveValue('');
  });
}

test('scenario D rejects torque in the form and returns 422 at the API', async ({
  page,
  request,
}) => {
  let posts = 0;
  page.on('request', (request) => {
    if (request.url().endsWith(api) && request.method() === 'POST') posts++;
  });
  await page.goto('/prediction');
  await preset(page, 'Typical');
  await page.getByLabel('Torque').fill('-1');
  await page.getByRole('button', { name: 'Run prediction' }).click();
  await expect(page.getByRole('alert')).toContainText(
    'Check the marked inputs',
  );
  await expect(page.getByLabel('Torque')).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  expect(posts).toBe(0);
  await screenshot(page, 'scenario-d');
  const invalid = await request.post(api, {
    data: { ...readings[0], torque: -1 },
  });
  expect(invalid.status()).toBe(422);
  expect(await invalid.json()).toHaveProperty('message');
});

for (const width of [360, 390, 768, 1024, 1440, 1920]) {
  test('five routes at ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const [path, heading] of pages) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading);
      if (path === '/results' || path === '/experiments') {
        await expect(page.locator('.plot svg').first()).toBeVisible();
        const plots = await page.locator('.plot').evaluateAll((items) =>
          items.every((plot) => {
            const svg = plot.querySelector('svg.recharts-surface');
            return (
              !!svg &&
              svg.clientWidth > 0 &&
              svg.clientWidth <= plot.clientWidth + 1
            );
          }),
        );
        expect(plots).toBe(true);
      }
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      if (path === '/experiments' && width === 360) {
        const baseline = page
          .locator('.ui-metric')
          .filter({ hasText: 'Baseline' });
        await expect(baseline.locator('bdi')).toHaveText('DummyClassifier');
        await expect(baseline.locator('wbr')).toHaveCount(1);
      }
      if (path === '/results' && width === 360) {
        const table = page.getByRole('region', {
          name: 'Classification decisions',
        });
        await table.focus();
        await expect(table).toBeFocused();
        await page.keyboard.press('ArrowRight');
        await expect
          .poll(() => table.evaluate((element) => element.scrollLeft))
          .toBeGreaterThan(0);
      }
      if (path === '/prediction') {
        const form = await page
          .locator('.prediction-layout > :first-child')
          .boundingBox();
        const result = await page
          .locator('.prediction-layout > :last-child')
          .boundingBox();
        expect(
          !!form &&
            !!result &&
            (width < 1120
              ? result.y >= form.y + form.height
              : result.x > form.x),
        ).toBe(true);
      }
      if (width < 1024) {
        const menu = page.getByRole('button', { name: 'Open navigation' });
        await expect(menu).toBeVisible();
        expect((await menu.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      } else {
        await expect(page.locator('.shell-sidebar')).toBeVisible();
      }
      if (width === 360)
        await screenshot(page, 'mobile-' + (path.slice(1) || 'home'));
    }
  });
}

test('English and Arabic light and dark, preferences and prediction persistence', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/prediction');
  await preset(page, 'Extreme conditions');
  await predict(page);
  const html = page.locator('html');
  const panel = page.locator('.prediction-result');
  await expect(html).toHaveAttribute('lang', 'en');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await screenshot(page, 'english-light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await expect(html).toHaveAttribute('data-theme', 'dark');
  await screenshot(page, 'english-dark');
  await page.getByRole('button', { name: 'Switch language to Arabic' }).click();
  await expect(html).toHaveAttribute('lang', 'ar');
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(panel).toContainText('0.7976');
  await expect(panel.getByText('عطل متوقّع', { exact: true })).toBeVisible();
  await expect(panel.locator('li')).toHaveCount(5);
  await expect(page.locator('input[name=torque]')).toHaveValue('78');
  await screenshot(page, 'arabic-dark');
  await page.getByRole('button', { name: 'التبديل إلى المظهر الفاتح' }).click();
  await expect(panel).toContainText('0.7976');
  await screenshot(page, 'arabic-light');
  await page.reload();
  await expect(html).toHaveAttribute('dir', 'rtl');
  await expect(html).toHaveAttribute('data-theme', 'light');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/results');
  await expect(page.locator('.plot svg').first()).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(390);
  await screenshot(page, 'arabic-mobile-results');
  const arabicHeadings = [
    'الصيانة الصناعية الذكية',
    'التنبؤ',
    'النتائج والتحليل',
    'التجارب',
    'حول المشروع',
  ];
  for (const [i, [path]] of pages.entries()) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      arabicHeadings[i] ?? '',
    );
    await expect(html).toHaveAttribute('dir', 'rtl');
  }
});

test('keyboard skip, mobile disclosure, focus, reduced motion and live status', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/prediction');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await expect(skip).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('main')).toBeFocused();
  const menu = page.locator('button[aria-controls=mobile-navigation]');
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Tab');
  await expect(page.locator('#mobile-navigation a').first()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await preset(page, 'Typical');
  await expect(page.getByLabel('Torque')).toHaveValue('40');
  await predict(page);
  await expect(
    page.locator('[aria-live=polite][aria-atomic=true]'),
  ).toContainText('No failure predicted');
  expect(
    await page.evaluate(
      () => matchMedia('(prefers-reduced-motion: reduce)').matches,
    ),
  ).toBe(true);
});

test('real scientific exports match displayed holdout and development summaries', async ({
  page,
}) => {
  function rows(filename: string) {
    return readFileSync('../results/metrics/' + filename, 'utf8')
      .trim()
      .split(/\r?\n/);
  }
  const [header, , deployment] = rows('final_holdout_metrics.csv');
  const values = Object.fromEntries(
    header
      ?.split(',')
      .map((key, i) => [key, Number(deployment?.split(',')[i])]) ?? [],
  );
  await page.goto('/results');
  for (const key of ['accuracy', 'balanced_accuracy', 'precision', 'recall']) {
    await expect(
      page
        .getByText(((values[key] ?? 0) * 100).toFixed(2) + '%', { exact: true })
        .first(),
    ).toBeVisible();
  }
  for (const key of ['f1', 'f2', 'average_precision', 'roc_auc']) {
    const actual = values[key] ?? 0;
    await expect(
      page.getByText(actual.toFixed(3), { exact: true }).first(),
    ).toBeVisible();
  }
  const matrix = page.getByRole('table', { name: 'Frozen threshold counts' });
  for (const key of ['tn', 'fp', 'fn', 'tp']) {
    await expect(
      matrix.getByText(new Intl.NumberFormat('en').format(values[key] ?? 0), {
        exact: true,
      }),
    ).toBeVisible();
  }
  await expect(page.getByText(/80% recall target was not met/)).toBeVisible();
  await expect(page.getByRole('figure').first()).toBeVisible();
  await page.goto('/experiments');
  const selection = rows('selected_configurations.csv');
  const selectionColumns = selection[0]?.split(',') ?? [];
  const apFromRight =
    selectionColumns.indexOf('average_precision_mean') -
    selectionColumns.length;
  for (const row of selection.slice(1)) {
    // All columns from average precision onward are numeric. Counting from
    // the right avoids splitting quoted hyperparameter JSON into columns.
    const ap = new Intl.NumberFormat('en', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(Number(row.split(',').at(apFromRight)));
    await expect(
      page.getByRole('cell', { name: ap, exact: true }).first(),
    ).toBeVisible();
  }
  const successfulFits = rows('training_times.csv').filter((row) =>
    row.includes(',success,'),
  ).length;
  await expect(
    page.getByText(String(successfulFits), { exact: true }),
  ).toBeVisible();
  const failureRow = rows('target_distribution.csv')
    .find((row) => row.startsWith('1,'))
    ?.split(',');
  expect(failureRow).toBeDefined();
  await expect(
    page.getByText(
      Number(failureRow?.[1]) +
        ' · ' +
        (Number(failureRow?.[2]) * 100).toFixed(2) +
        '%',
      { exact: true },
    ),
  ).toBeVisible();
  await page.goto('/');
  const total = Number(
    rows('dataset_checks.csv')
      .find((row) => row.startsWith('rows,'))
      ?.split(',')[1],
  );
  await expect(
    page.getByText(new Intl.NumberFormat('en').format(total), { exact: true }),
  ).toBeVisible();
  await page.goto('/about');
  await expect(
    page.getByText(/not external industrial validation/),
  ).toBeVisible();
  await expect(page.getByText(/scores are uncalibrated/)).toBeVisible();
});

test('isolated failure handling: network failure, timeout, retry and canceled stale result', async ({
  page,
}) => {
  await page.goto('/prediction');
  await preset(page, 'Typical');
  await page.route('**/api/v1/predict', (route) => route.abort('failed'), {
    times: 1,
  });
  await page.getByRole('button', { name: 'Run prediction' }).click();
  await expect(page.getByRole('alert')).toContainText('service is unavailable');
  let release = () => {};
  let handled = Promise.resolve();
  await page.route(
    '**/api/v1/predict',
    (route) => {
      handled = new Promise<void>((resolve) => {
        release = resolve;
      }).then(() => route.abort('timedout'));
      return handled;
    },
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.getByRole('status')).toContainText('Running inference');
  await expect(page.getByRole('alert')).toContainText('timed out', {
    timeout: 15000,
  });
  release();
  await handled;
  const response = page.waitForResponse((response) =>
    response.url().endsWith(api),
  );
  await page.getByRole('button', { name: 'Try again' }).click();
  expect((await response).ok()).toBe(true);
  await expect(page.locator('.prediction-result')).toContainText(
    'No failure predicted',
  );
  let allowResponse = () => {};
  const paused = new Promise<void>((resolve) => {
    allowResponse = resolve;
  });
  let realResponseArrived = () => {};
  const arrived = new Promise<void>((resolve) => {
    realResponseArrived = resolve;
  });
  await page.route(
    '**/api/v1/predict',
    async (route) => {
      const realResponse = await route.fetch();
      realResponseArrived();
      await paused;
      await route.fulfill({ response: realResponse });
    },
    { times: 1 },
  );
  await page.getByRole('button', { name: 'Run prediction' }).click();
  await arrived;
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  allowResponse();
  await expect(page.getByText('No prediction yet')).toBeVisible();
  await preset(page, 'High tool wear');
  await predict(page);
  await expect(page.locator('.prediction-result')).toContainText('0.4227');
  await expect(page.getByRole('alert')).toHaveCount(0);
});
