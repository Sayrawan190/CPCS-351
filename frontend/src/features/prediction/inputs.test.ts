import { expect, it } from 'vitest';
import { parseReadings, presets } from './inputs';
import { formatScore } from './score';

function values(field: string, input: string) {
  const form = new FormData();
  for (const [key, value] of Object.entries(presets[0].readings))
    form.set(key, String(value));
  form.set(field, input);
  return parseReadings(form);
}

it.each([
  ['product_type', 'X'],
  ['torque', ''],
  ['torque', 'abc'],
  ['torque', '0x10'],
  ['tool_wear', '-1'],
  ['air_temperature', '0'],
  ['torque', 'Infinity'],
  ['torque', 'NaN'],
  ['torque', '1e309'],
  ['torque', '1e100'],
])('rejects %s=%s without sending changed readings', (field, input) => {
  expect(values(field, input)).toHaveProperty('errors.' + field);
});

it('preserves decimals, zero magnitudes, and valid out-of-range values', () => {
  expect(values('air_temperature', '306.17')).toHaveProperty(
    'request.air_temperature',
    306.17,
  );
  expect(values('rotational_speed', '0')).toHaveProperty(
    'request.rotational_speed',
    0,
  );
  expect(values('torque', '4.25e1')).toHaveProperty('request.torque', 42.5);
});

it('keeps scores on either side of the threshold visibly distinct', () => {
  expect(formatScore(0.22000518173981148, 0.22)).toBe('0.22000518173981148');
  expect(formatScore(0.2199999, 0.22)).toBe('0.2199999');
  expect(formatScore(0.22, 0.22)).toBe('0.2200');
});
