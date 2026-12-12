import { useAppearance } from '../../app/appearance-context';
import { useCopy } from '../../app/page-copy';
import { Alert, StatusIndicator } from '../../components/feedback';
import { decimal } from '../science/data';
import { numericFields } from './inputs';
import { formatScore } from './score';
import type { PredictionResponse } from './inputs';

export function PredictionResult({ result }: { result: PredictionResponse }) {
  const { language, t } = useAppearance();
  const c = useCopy();
  const label = c(['Failure score', 'درجة العطل']);
  const threshold = c(['Frozen decision threshold', 'عتبة القرار الثابتة']);
  const labelFor = (warning: string) => {
    if (language === 'en') return warning;
    const match =
      /^(.*?) \[([^\]]+)\] is outside the development range (\S+) to (\S+) \S+\.$/.exec(
        warning,
      );
    const field = numericFields.find(({ label }) => label[0] === match?.[1]);
    return field && match ? (
      <>
        {field.label[1]} خارج نطاق التطوير{' '}
        <bdi>
          {match[3]}–{match[4]} {field.unit}
        </bdi>
        .
      </>
    ) : (
      'إحدى القياسات خارج نطاق بيانات التطوير.'
    );
  };
  return (
    <div
      className="prediction-result"
      data-outcome={result.predicted_class === 1 ? 'failure' : 'normal'}
    >
      <StatusIndicator
        tone={result.predicted_class === 1 ? 'failure' : 'success'}
        label={
          result.predicted_class === 1
            ? c(['Failure predicted', 'عطل متوقّع'])
            : c(['No failure predicted', 'لم يُتوقّع عطل'])
        }
      />
      <div className="score-heading">
        <strong>{label}</strong>
        <bdi>
          {formatScore(result.failure_score, result.decision_threshold)}
        </bdi>
      </div>
      <div
        className="score-gauge"
        dir="ltr"
        data-tone={result.predicted_class === 1 ? 'failure' : 'success'}
      >
        <meter
          min={0}
          max={1}
          value={result.failure_score}
          aria-label={label}
        />
        <span
          className="score-marker"
          style={{ insetInlineStart: result.decision_threshold * 100 + '%' }}
          aria-hidden="true"
        />
        <div aria-hidden="true" className="score-scale">
          <span>0</span>
          <span>1</span>
        </div>
      </div>
      <p>
        <span className="threshold-key" aria-hidden="true" />
        {threshold} <bdi>{decimal(result.decision_threshold, 2)}</bdi>
      </p>
      <dl className="model-facts result-features">
        <div>
          <dt>{c(['Temperature difference', 'فرق الحرارة'])}</dt>
          <dd>
            <bdi>{decimal(result.temperature_difference_k, 1)} K</bdi>
          </dd>
        </div>
        <div>
          <dt>{c(['Mechanical power', 'القدرة الميكانيكية'])}</dt>
          <dd>
            <bdi>{decimal(result.mechanical_power_w, 1)} W</bdi>
          </dd>
        </div>
      </dl>
      {result.input_range_warnings.length > 0 && (
        <Alert
          tone="warning"
          title={c(['Input-range warnings', 'تحذيرات نطاق المدخلات'])}
        >
          <ul>
            {result.input_range_warnings.map((warning, index) => (
              <li key={index}>{labelFor(warning)}</li>
            ))}
          </ul>
        </Alert>
      )}
      <p className="ui-muted">{t('modelLimit')}</p>
    </div>
  );
}
