import { useState } from 'react';
import { api } from '../services/api';
import type { components } from '../types/api.generated';
import { useAppearance } from '../app/appearance-context';
import { Button } from '../components/controls';
import {
  ErrorState,
  LoadingState,
  StatusIndicator,
} from '../components/feedback';
import { Card, PageHeader } from '../components/surfaces';

const example: components['schemas']['PredictionRequest'] = {
  product_type: 'L',
  air_temperature: 300,
  process_temperature: 310,
  rotational_speed: 1500,
  torque: 40,
  tool_wear: 120,
};

export function ApiVerification() {
  const { t } = useAppearance();
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const [result, setResult] =
    useState<components['schemas']['PredictionResponse']>();

  async function verify() {
    setPending(true);
    setFailed(false);
    setResult(undefined);
    try {
      const health = await api.health();
      if (!health.model_available) {
        setFailed(true);
        return;
      }
      setResult(await api.predict(example));
    } catch {
      setFailed(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader title={t('apiCheck')} description={t('apiDescription')} />
      <Card>
        <Button busy={pending} onClick={() => void verify()}>
          {t('runCheck')}
        </Button>
        {pending && <LoadingState label={t('checking')} />}
        {failed && <ErrorState>{t('checkFailed')}</ErrorState>}
        {result && (
          <div role="status">
            <StatusIndicator label={t('ready')} tone="success" />
            <pre className="preview-json" dir="ltr">
              {JSON.stringify(result, null, 2)}
            </pre>
          </div>
        )}
      </Card>
    </>
  );
}
