import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { log } from 'node:console';
import { fileURLToPath, URL } from 'node:url';
import { createServer } from 'vite';

const frontend = 'http://127.0.0.1:5173';
const backend = 'http://127.0.0.1:8000';
const fetch = globalThis.fetch;
const vite = await createServer({
  configFile: false,
  cacheDir: 'node_modules/.vite-integration',
  server: { middlewareMode: true, hmr: false, watch: null },
});

try {
  const page = await fetch(frontend);
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<title>PredictAI<\/title>/);
  assert.equal((await fetch(frontend + '/src/main.tsx')).status, 200);
  for (const route of ['/prediction', '/results', '/experiments', '/about']) {
    const document = await fetch(frontend + route);
    assert.equal(document.status, 200);
    assert.match(await document.text(), /<div id="root"><\/div>/);
  }
  assert.equal((await fetch(frontend + '/cnc-cell.svg')).status, 200);

  const { createApi } = await vite.ssrLoadModule('/src/services/api.ts');
  const api = createApi(frontend + '/api/v1');
  assert.equal((await api.health()).model_available, true);
  const project = new URL('../../', import.meta.url);
  const { cases, invalid } = JSON.parse(
    execFileSync(
      fileURLToPath(new URL('.venv/Scripts/python.exe', project)),
      ['-m', 'frontend.scripts.model_parity'],
      { cwd: project, encoding: 'utf8' },
    ),
  );
  const outputs = [];
  for (const { name, reading, expected } of cases) {
    const raw = await fetch(backend + '/api/v1/predict', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reading),
    });
    assert.equal(raw.status, 200);
    const direct = await raw.json();
    const prediction = await api.predict(reading);
    assert.deepEqual(prediction, direct, name);
    for (const key of [
      'failure_score',
      'temperature_difference_k',
      'mechanical_power_w',
    ]) {
      assert.ok(
        Math.abs(prediction[key] - expected[key]) <= 1e-10,
        name + ' ' + key,
      );
    }
    for (const key of [
      'predicted_class',
      'decision_threshold',
      'input_range_warnings',
    ]) {
      assert.deepEqual(prediction[key], expected[key], name + ' ' + key);
    }
    outputs.push({ name, reading, prediction });
  }
  assert.deepEqual(
    outputs.slice(0, 3).map(({ prediction }) => prediction.predicted_class),
    [0, 1, 1],
  );
  const { presets } = await vite.ssrLoadModule(
    '/src/features/prediction/inputs.ts',
  );
  assert.deepEqual(
    presets.map(({ readings }) => readings),
    cases.slice(0, 3).map(({ reading }) => reading),
  );
  assert.equal(outputs[2].prediction.input_range_warnings.length, 5);
  assert.equal((await api.modelInfo()).decision_threshold, 0.22);
  assert.equal(
    (await api.metrics()).results.find((row) => row.decision === 'deployment')
      ?.tp,
    27,
  );
  assert.equal((await api.experiments()).successful_fits, 167);
  assert.equal((await api.dataInsights()).checks.rows, 10000);
  await assert.rejects(api.predict(invalid), {
    kind: 'validation',
    status: 422,
  });

  assert.equal((await fetch(backend + '/docs')).status, 200);
  const schema = await (await fetch(backend + '/openapi.json')).json();
  assert.equal(Object.keys(schema.paths).length, 6);
  log(
    'Verified all five route documents, CNC asset, and six API routes through the live frontend client.',
  );
  log(JSON.stringify(outputs, null, 2));
} finally {
  await vite.close();
}
