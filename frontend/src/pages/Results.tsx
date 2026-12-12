import { useAppearance } from '../app/appearance-context';
import { useCopy } from '../app/page-copy';
import type { Bilingual } from '../app/page-copy';
import { Badge } from '../components/feedback';
import { Resource } from '../components/Resource';
import {
  Card,
  MetricCard,
  PageHeader,
  SectionHeader,
  Table,
} from '../components/surfaces';
import { CurveChart, StudyBars } from '../features/science/Charts';
import { count, decimal, loadResults, percent } from '../features/science/data';
import science from '../features/science/holdout.generated.json';
import { featureLabel } from '../features/science/labels';

type Result = Awaited<ReturnType<typeof loadResults>>['frozen'];
const metrics = [
  [
    'accuracy',
    ['Accuracy', 'الدقة الكلية'],
    [
      'All correctly classified observations.',
      'نسبة جميع المشاهدات المصنفة بشكل صحيح.',
    ],
    true,
  ],
  [
    'balanced_accuracy',
    ['Balanced accuracy', 'الدقة المتوازنة'],
    ['Average recall across the two classes.', 'متوسط الاستدعاء للفئتين.'],
    true,
  ],
  [
    'precision',
    ['Failure precision', 'الإحكام للأعطال'],
    [
      'Share of predicted failures that were actual failures.',
      'نسبة الأعطال الفعلية من الحالات المصنفة كأعطال.',
    ],
    true,
  ],
  [
    'recall',
    ['Failure recall', 'استدعاء الأعطال'],
    [
      'Share of actual failures detected.',
      'نسبة الأعطال الفعلية التي اكتشفها النموذج.',
    ],
    true,
  ],
  [
    'f1',
    ['F1', 'مقياس F1'],
    [
      'Harmonic mean of precision and recall.',
      'المتوسط التوافقي للإحكام والاستدعاء.',
    ],
    false,
  ],
  [
    'f2',
    ['F2', 'مقياس F2'],
    [
      'Weights recall more heavily than precision.',
      'يمنح الاستدعاء وزنًا أكبر من الإحكام.',
    ],
    false,
  ],
  [
    'average_precision',
    ['Average precision', 'متوسط الإحكام'],
    [
      'Summarizes precision as recall increases.',
      'يلخّص الإحكام مع زيادة الاستدعاء.',
    ],
    false,
  ],
  [
    'roc_auc',
    ['ROC-AUC', 'المساحة تحت منحنى ROC'],
    [
      'Measures ranking across thresholds.',
      'يقيس جودة ترتيب الحالات عبر العتبات المختلفة.',
    ],
    false,
  ],
] as const satisfies ReadonlyArray<
  readonly [keyof Result, Bilingual, Bilingual, boolean]
>;

const counts = [
  ['tn', ['True negatives', 'سلبيات صحيحة']],
  ['fp', ['False positives', 'إيجابيات كاذبة']],
  ['fn', ['False negatives', 'سلبيات كاذبة']],
  ['tp', ['True positives', 'إيجابيات صحيحة']],
] as const;

function ConfusionMatrix({ result }: { result: Result }) {
  const c = useCopy();
  const normal = c(['Normal', 'عادي']);
  const failure = c(['Failure', 'عطل']);
  return (
    <Card>
      <SectionHeader
        title={c(['Confusion matrix', 'مصفوفة الالتباس'])}
        description={c([
          'Rows are actual classes. Columns are predicted classes.',
          'تمثّل الصفوف الفئات الفعلية، والأعمدة الفئات المتوقعة.',
        ])}
      />
      <div className="matrix">
        <Table caption={c(['Frozen threshold counts', 'أعداد العتبة الثابتة'])}>
          <thead>
            <tr>
              <th scope="col">{c(['Actual / predicted', 'فعلي / متوقّع'])}</th>
              <th scope="col">{normal}</th>
              <th scope="col">{failure}</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">{normal}</th>
              {counts.slice(0, 2).map(([key, label]) => (
                <td key={key} className={'matrix-' + key}>
                  <strong>{count(result[key])}</strong>
                  <small>{c(label)}</small>
                </td>
              ))}
            </tr>
            <tr>
              <th scope="row">{failure}</th>
              {counts.slice(2).map(([key, label]) => (
                <td key={key} className={'matrix-' + key}>
                  <strong>{count(result[key])}</strong>
                  <small>{c(label)}</small>
                </td>
              ))}
            </tr>
          </tbody>
        </Table>
      </div>
    </Card>
  );
}

function ThresholdComparison({
  baseline,
  frozen,
}: {
  baseline: Result;
  frozen: Result;
}) {
  const c = useCopy();
  return (
    <Card>
      <SectionHeader
        title={c(['Threshold comparison', 'مقارنة العتبات'])}
        description={c([
          'Two fixed decisions evaluated against the same internal holdout.',
          'قُيّم قراران ثابتان على مجموعة التقييم الداخلية نفسها.',
        ])}
      />
      <Table caption={c(['Classification decisions', 'قرارات التصنيف'])}>
        <thead>
          <tr>
            <th scope="col">{c(['Metric', 'المقياس'])}</th>
            <th scope="col">
              {c(['Default', 'الافتراضية'])}{' '}
              <bdi>{decimal(baseline.threshold, 2)}</bdi>
            </th>
            <th scope="col">
              {c(['Frozen', 'الثابتة'])}{' '}
              <bdi>{decimal(frozen.threshold, 2)}</bdi>
            </th>
          </tr>
        </thead>
        <tbody>
          {metrics.slice(0, 4).map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{c(label)}</th>
              <td>
                <bdi>{percent(baseline[key])}</bdi>
              </td>
              <td>
                <bdi>{percent(frozen[key])}</bdi>
              </td>
            </tr>
          ))}
          {counts.map(([key, label]) => (
            <tr key={key}>
              <th scope="row">{c(label)}</th>
              <td>{count(baseline[key])}</td>
              <td>{count(frozen[key])}</td>
            </tr>
          ))}
        </tbody>
      </Table>
      <p>
        {c(['The frozen threshold detected', 'اكتشفت العتبة الثابتة'])}{' '}
        <bdi>{count(frozen.tp - baseline.tp)}</bdi>{' '}
        {c(['additional failures and produced', 'أعطالًا إضافية وأنتجت'])}{' '}
        <bdi>{count(frozen.fp - baseline.fp)}</bdi>{' '}
        {c([
          'additional false alarms. The intended 80% recall target was not met.',
          'إنذارًا كاذبًا إضافيًا. لم يتحقق هدف الاستدعاء البالغ 80٪.',
        ])}
      </p>
    </Card>
  );
}

export function Results() {
  const { t } = useAppearance();
  const c = useCopy();
  return (
    <>
      <PageHeader title={t('results')} description={t('resultsDescription')} />
      <Resource load={loadResults}>
        {({ frozen, baseline }) => (
          <>
            <Card className="evaluation-intro">
              <Badge tone="info">
                {c(['Internal holdout', 'مجموعة التقييم الداخلية المحجوزة'])}
              </Badge>
              <SectionHeader
                title={c(['Final model evaluation', 'التقييم النهائي للنموذج'])}
              />
              <dl className="model-facts">
                <div>
                  <dt>{c(['Observations', 'المشاهدات'])}</dt>
                  <dd>{count(frozen.records)}</dd>
                </div>
                <div>
                  <dt>{c(['Normal', 'عادية'])}</dt>
                  <dd>{count(frozen.records - frozen.failures)}</dd>
                </div>
                <div>
                  <dt>{c(['Failures', 'أعطال'])}</dt>
                  <dd>{count(frozen.failures)}</dd>
                </div>
                <div>
                  <dt>{c(['Frozen threshold', 'العتبة الثابتة'])}</dt>
                  <dd>{decimal(frozen.threshold, 2)}</dd>
                </div>
              </dl>
              <p className="ui-muted">
                {c([
                  'The synthetic holdout was excluded from model fitting and threshold selection. Its observations were included in the earlier full-data exploration.',
                  'استُبعدت مجموعة التقييم الاصطناعية من تدريب النموذج واختيار العتبة، وشمل الاستكشاف السابق لكامل البيانات مشاهداتها.',
                ])}
              </p>
            </Card>
            <div className="metric-grid">
              {metrics.map(([key, label, detail, isPercent]) => (
                <MetricCard
                  key={key}
                  label={c(label)}
                  detail={c(detail)}
                  value={
                    <bdi>
                      {isPercent ? percent(frozen[key]) : decimal(frozen[key])}
                    </bdi>
                  }
                />
              ))}
            </div>
            <div className="content-grid">
              <ConfusionMatrix result={frozen} />
              <ThresholdComparison baseline={baseline} frozen={frozen} />
            </div>
            <StudyBars
              title={c([
                'Operating-point trade-off',
                'المفاضلة بين نقطتي القرار',
              ])}
              description={c([
                'The frozen decision recovers more failures at the expense of precision.',
                'يكتشف القرار الثابت أعطالًا أكثر مقابل انخفاض الإحكام.',
              ])}
              data={metrics
                .filter(
                  ([key]) =>
                    key === 'precision' ||
                    key === 'recall' ||
                    key === 'balanced_accuracy',
                )
                .map(([key, label]) => ({
                  label: c(label),
                  baseline: baseline[key],
                  frozen: frozen[key],
                }))}
              series={[
                {
                  key: 'baseline',
                  label:
                    c(['Default threshold', 'العتبة الافتراضية']) +
                    ' · ' +
                    decimal(baseline.threshold, 2),
                  color: 'var(--chart-1)',
                },
                {
                  key: 'frozen',
                  label:
                    c(['Frozen threshold', 'العتبة الثابتة']) +
                    ' · ' +
                    decimal(frozen.threshold, 2),
                  color: 'var(--chart-2)',
                },
              ]}
            />
            <div className="content-grid">
              <CurveChart
                title={c(['Precision–recall', 'الإحكام والاستدعاء'])}
                step
                data={science.pr}
                description={c([
                  'Internal holdout. Shows the trade-off between false alarms and failures detected as the threshold changes.',
                  'مجموعة التقييم الداخلية. يوضّح المفاضلة بين الإنذارات الكاذبة والأعطال المكتشفة مع تغيّر العتبة.',
                ])}
                xLabel={c(['Recall', 'الاستدعاء'])}
                yLabel={c(['Precision', 'الإحكام'])}
              />
              <CurveChart
                title={c(['ROC curve', 'منحنى ROC'])}
                data={science.roc}
                description={c([
                  'Internal holdout. Compares the true- and false-positive rates across thresholds.',
                  'مجموعة التقييم الداخلية. يقارن معدلي الإيجابيات الصحيحة والكاذبة عبر العتبات.',
                ])}
                xLabel={c(['False-positive rate', 'معدل الإيجابيات الكاذبة'])}
                yLabel={c(['True-positive rate', 'معدل الإيجابيات الصحيحة'])}
              />
            </div>
            <div className="content-grid">
              <StudyBars
                horizontal
                height={390}
                title={c(['Feature importance', 'أهمية الخصائص'])}
                description={c([
                  'Mean decrease in impurity. Correlated inputs can share importance, and importance does not establish causality.',
                  'متوسط انخفاض عدم النقاء. قد تتقاسم المدخلات المترابطة الأهمية، ولا تثبت الأهمية علاقة سببية.',
                ])}
                data={science.importance.map(({ feature, value }) => ({
                  label: c(featureLabel(feature)),
                  value,
                }))}
                series={[
                  {
                    key: 'value',
                    label: c(['Importance', 'الأهمية']),
                    color: 'var(--chart-2)',
                  },
                ]}
              />
              <Card>
                <SectionHeader
                  title={c(['Error analysis', 'تحليل الأخطاء'])}
                  description={c([
                    'Median measurements among false alarms and missed failures at the frozen threshold.',
                    'وسيط القياسات للإنذارات الكاذبة والأعطال الفائتة عند العتبة الثابتة.',
                  ])}
                />
                <Table caption={c(['Error groups', 'مجموعات الأخطاء'])}>
                  <thead>
                    <tr>
                      <th scope="col">{c(['Group', 'المجموعة'])}</th>
                      <th scope="col">{c(['Measurement', 'القياس'])}</th>
                      <th scope="col">{c(['Median', 'الوسيط'])}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {science.errors.map((row) => (
                      <tr key={row.error + row.measurement}>
                        <td>
                          {row.error === 'false_positive'
                            ? c(['False alarms', 'إنذارات كاذبة'])
                            : c(['Missed failures', 'أعطال فائتة'])}
                        </td>
                        <td>{c(featureLabel(row.measurement))}</td>
                        <td>{decimal(row.median, 1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
            </div>
            <Card>
              <SectionHeader title={c(['Key findings', 'أبرز النتائج'])} />
              <ul className="scientific-list">
                <li>
                  {c([
                    'Failures are rare. A high overall accuracy can coexist with missed failures, so failure recall is reported separately.',
                    'الأعطال نادرة. قد تترافق الدقة الكلية المرتفعة مع أعطال فائتة، لذلك نعرض استدعاء الأعطال على حدة.',
                  ])}
                </li>
                <li>
                  {c([
                    'Lowering the threshold improved recall and increased false alarms. Choosing a threshold depends on the cost of both error types.',
                    'زاد الاستدعاء والإنذارات الكاذبة مع خفض العتبة. يعتمد اختيارها على تكلفة كلا نوعي الخطأ.',
                  ])}
                </li>
                <li>
                  {c([
                    'External evaluation with real operating data is required before using this model in industrial decisions.',
                    'يلزم تقييم خارجي ببيانات تشغيل حقيقية قبل استخدام النموذج في القرارات الصناعية.',
                  ])}
                </li>
              </ul>
            </Card>
          </>
        )}
      </Resource>
    </>
  );
}
