import { Activity } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { useAppearance } from '../app/appearance-context';
import { useCopy } from '../app/page-copy';
import { Button, NumericInput, SelectField } from '../components/controls';
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
} from '../components/feedback';
import { Card, PageHeader, SectionHeader } from '../components/surfaces';
import {
  numericFields,
  parseReadings,
  presets,
} from '../features/prediction/inputs';
import type {
  FieldErrors,
  PredictionResponse,
} from '../features/prediction/inputs';
import { PredictionResult } from '../features/prediction/PredictionResult';
import { api } from '../services/api';
import { ApiError } from '../types/errors';

export function Prediction() {
  const { t } = useAppearance();
  const c = useCopy();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<
    'unavailable' | 'validation' | 'other' | 'timeout'
  >();
  const [result, setResult] = useState<PredictionResponse>();
  const [features, setFeatures] = useState<
    Awaited<ReturnType<typeof api.modelInfo>>['input_features']
  >([]);
  const form = useRef<HTMLFormElement>(null);
  const errorSummary = useRef<HTMLDivElement>(null);
  const inFlight = useRef<AbortController | null>(null);

  useEffect(() => {
    let active = true;
    const metadata = new AbortController();
    void api.modelInfo(metadata.signal).then(
      ({ input_features }) => {
        if (active) setFeatures(input_features);
      },
      () => {
        // Range guidance is supplemental. Submission still checks the inference service.
      },
    );
    return () => {
      active = false;
      metadata.abort();
      inFlight.current?.abort();
      inFlight.current = null;
    };
  }, []);

  useEffect(() => {
    if (Object.keys(errors).length > 0) errorSummary.current?.focus();
  }, [errors]);

  function clearResult() {
    inFlight.current?.abort();
    inFlight.current = null;
    setBusy(false);
    setErrors({});
    setError(undefined);
    setResult(undefined);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    clearResult();
    const parsed = parseReadings(new FormData(event.currentTarget));
    if ('errors' in parsed) {
      setErrors(parsed.errors);
      return;
    }
    setBusy(true);
    const request = new AbortController();
    inFlight.current = request;
    try {
      const next = await api.predict(parsed.request, request.signal);
      if (inFlight.current === request) setResult(next);
    } catch (failure) {
      if (inFlight.current !== request) return;
      setError(
        failure instanceof ApiError &&
          (failure.kind === 'unavailable' || failure.kind === 'network')
          ? 'unavailable'
          : failure instanceof ApiError && failure.kind === 'validation'
            ? 'validation'
            : failure instanceof ApiError && failure.kind === 'timeout'
              ? 'timeout'
              : 'other',
      );
    } finally {
      if (inFlight.current === request) {
        inFlight.current = null;
        setBusy(false);
      }
    }
  }

  return (
    <>
      <PageHeader
        title={t('prediction')}
        description={t('predictionDescription')}
      />
      <div className="prediction-layout">
        <Card>
          <SectionHeader
            title={c(['Machine inputs', 'مدخلات الآلة'])}
            description={c([
              'Enter readings in the units shown. Development ranges guide interpretation; valid readings can fall outside them.',
              'أدخل القراءات بالوحدات الموضّحة. تساعد نطاقات التطوير على التفسير، وقد تقع قراءات صالحة خارجها.',
            ])}
          />
          <div className="preset-group">
            <p className="ui-muted">
              {c(['Illustrative inputs', 'مدخلات توضيحية'])}
            </p>
            <div className="page-actions">
              {presets.map(({ label, readings }) => (
                <Button
                  key={label[0]}
                  variant="secondary"
                  disabled={busy}
                  onClick={() => {
                    for (const [name, value] of Object.entries(readings)) {
                      const control = form.current?.elements.namedItem(name);
                      if (
                        control instanceof HTMLInputElement ||
                        control instanceof HTMLSelectElement
                      )
                        control.value = String(value);
                    }
                    clearResult();
                  }}
                >
                  {c(label)}
                </Button>
              ))}
            </div>
          </div>
          <form
            ref={form}
            className="machine-form"
            noValidate
            onSubmit={(event) => void submit(event)}
            onReset={clearResult}
            onChange={clearResult}
          >
            {Object.keys(errors).length > 0 && (
              <div tabIndex={-1} ref={errorSummary} className="form-message">
                <Alert
                  tone="failure"
                  title={c([
                    'Check the marked inputs',
                    'تحقّق من المدخلات المحددة',
                  ])}
                  announce
                />
              </div>
            )}
            <SelectField
              name="product_type"
              label={t('type')}
              required
              disabled={busy}
              defaultValue=""
              error={errors.product_type && c(errors.product_type)}
            >
              <option value="">{c(['Choose a type', 'اختر نوعًا'])}</option>
              {['L', 'M', 'H'].map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </SelectField>
            {numericFields.map((field) => {
              const fieldError = errors[field.name];
              const range = features.find(
                (feature) => feature.field === field.name,
              )?.development_range;
              return (
                <NumericInput
                  key={field.name}
                  name={field.name}
                  label={c(field.label)}
                  unit={field.unit}
                  required
                  step="any"
                  min={field.positive ? undefined : 0}
                  disabled={busy}
                  hint={
                    range ? (
                      <>
                        {c(['Development range', 'نطاق التطوير'])}{' '}
                        <bdi dir="ltr">{range.join('–')}</bdi>
                      </>
                    ) : undefined
                  }
                  error={fieldError && c(fieldError)}
                />
              );
            })}
            <div className="page-actions form-message">
              <Button type="submit" busy={busy}>
                <Activity size={17} aria-hidden="true" />
                {c(['Run prediction', 'شغّل التنبؤ'])}
              </Button>
              <Button type="reset" variant="secondary">
                {c(['Reset', 'إعادة ضبط'])}
              </Button>
            </div>
          </form>
        </Card>
        <Card>
          <SectionHeader title={c(['Prediction result', 'نتيجة التنبؤ'])} />
          <p className="sr-only" aria-live="polite" aria-atomic="true">
            {result &&
              (result.predicted_class === 1
                ? c(['Failure predicted', 'عطل متوقّع'])
                : c(['No failure predicted', 'لم يُتوقّع عطل']))}
          </p>
          {busy && (
            <LoadingState
              label={c(['Running inference', 'جارٍ تشغيل الاستدلال'])}
            />
          )}
          {error && (
            <ErrorState
              onRetry={
                error === 'validation'
                  ? undefined
                  : () => form.current?.requestSubmit()
              }
            >
              {error === 'unavailable'
                ? c([
                    'The prediction service is unavailable. Check the backend and try again.',
                    'خدمة التنبؤ غير متاحة. تحقّق من الخادم وحاول مجددًا.',
                  ])
                : error === 'timeout'
                  ? c([
                      'The prediction timed out. Try again with the same readings.',
                      'انتهت مهلة التنبؤ. حاول مجددًا باستخدام القراءات نفسها.',
                    ])
                  : error === 'validation'
                    ? c([
                        'The backend rejected these readings. Check that the inputs and units are valid.',
                        'رفض الخادم هذه القراءات. تحقّق من صحة المدخلات والوحدات.',
                      ])
                    : c([
                        'The response could not be read. Try running prediction again.',
                        'تعذّرت قراءة الاستجابة. حاول تشغيل التنبؤ مجددًا.',
                      ])}
            </ErrorState>
          )}
          {result && <PredictionResult result={result} />}
          {!busy && !error && !result && (
            <EmptyState title={c(['No prediction yet', 'لا يوجد تنبؤ بعد'])}>
              {c([
                'Enter machine readings and run the model to see its classification and score.',
                'أدخل قراءات الآلة وشغّل النموذج لعرض التصنيف والدرجة.',
              ])}
            </EmptyState>
          )}
        </Card>
      </div>
    </>
  );
}
