import type { Bilingual } from '../../app/page-copy';
import type { components } from '../../types/api.generated';

export type PredictionRequest = components['schemas']['PredictionRequest'];
export type PredictionResponse = components['schemas']['PredictionResponse'];
export type RequestField = keyof PredictionRequest;

export const numericFields = [
  {
    name: 'air_temperature',
    label: ['Air temperature', 'درجة حرارة الهواء'],
    unit: 'K',
    positive: true,
  },
  {
    name: 'process_temperature',
    label: ['Process temperature', 'درجة حرارة العملية'],
    unit: 'K',
    positive: true,
  },
  {
    name: 'rotational_speed',
    label: ['Rotational speed', 'سرعة الدوران'],
    unit: 'rpm',
    positive: false,
  },
  {
    name: 'torque',
    label: ['Torque', 'عزم الدوران'],
    unit: 'Nm',
    positive: false,
  },
  {
    name: 'tool_wear',
    label: ['Tool wear', 'تآكل الأداة'],
    unit: 'min',
    positive: false,
  },
] as const satisfies ReadonlyArray<{
  name: Exclude<RequestField, 'product_type'>;
  label: Bilingual;
  unit: string;
  positive: boolean;
}>;

type NumericField = (typeof numericFields)[number]['name'];
export type FieldErrors = Partial<Record<RequestField, Bilingual>>;
// The backend rejects raw measurements beyond the model's float32 range
// and validates the derived measurements separately.
const MODEL_MAX = 3.4028234663852886e38;

export function parseReadings(
  form: FormData,
): { request: PredictionRequest } | { errors: FieldErrors } {
  const errors: FieldErrors = {};
  const values: Partial<Record<NumericField, number>> = {};
  const product = form.get('product_type');
  if (product !== 'L' && product !== 'M' && product !== 'H') {
    errors.product_type = ['Select a product type.', 'اختر نوع المنتج.'];
  }
  for (const field of numericFields) {
    const reading = form.get(field.name);
    const value =
      typeof reading === 'string' &&
      /^-?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(reading)
        ? Number(reading)
        : Number.NaN;
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      (field.positive && value === 0)
    ) {
      errors[field.name] = field.positive
        ? ['Enter a number greater than zero.', 'أدخل رقمًا أكبر من صفر.']
        : ['Enter zero or a positive number.', 'أدخل صفرًا أو رقمًا موجبًا.'];
    } else if (value > MODEL_MAX) {
      errors[field.name] = [
        'This reading exceeds the model’s numeric range.',
        'تتجاوز هذه القراءة النطاق العددي للنموذج.',
      ];
    } else values[field.name] = value;
  }
  const {
    air_temperature,
    process_temperature,
    rotational_speed,
    torque,
    tool_wear,
  } = values;
  if (
    (product === 'L' || product === 'M' || product === 'H') &&
    air_temperature !== undefined &&
    process_temperature !== undefined &&
    rotational_speed !== undefined &&
    torque !== undefined &&
    tool_wear !== undefined
  ) {
    return {
      request: {
        product_type: product,
        air_temperature,
        process_temperature,
        rotational_speed,
        torque,
        tool_wear,
      },
    };
  }
  return { errors };
}

export const presets = [
  {
    label: ['Typical', 'تشغيل اعتيادي'],
    readings: {
      product_type: 'L',
      air_temperature: 300,
      process_temperature: 310,
      rotational_speed: 1500,
      torque: 40,
      tool_wear: 120,
    },
  },
  {
    label: ['High tool wear', 'تآكل مرتفع'],
    readings: {
      product_type: 'M',
      air_temperature: 301,
      process_temperature: 310,
      rotational_speed: 1550,
      torque: 48,
      tool_wear: 230,
    },
  },
  {
    label: ['Extreme conditions', 'ظروف قصوى'],
    readings: {
      product_type: 'H',
      air_temperature: 306,
      process_temperature: 314,
      rotational_speed: 1100,
      torque: 78,
      tool_wear: 260,
    },
  },
] as const satisfies ReadonlyArray<{
  label: Bilingual;
  readings: PredictionRequest;
}>;
