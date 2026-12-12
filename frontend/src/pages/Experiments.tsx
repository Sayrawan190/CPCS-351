import { useAppearance } from '../app/appearance-context';
import { useCopy } from '../app/page-copy';
import { EmptyState, Badge } from '../components/feedback';
import { Resource } from '../components/Resource';
import {
  Card,
  MetricCard,
  PageHeader,
  SectionHeader,
  Table,
} from '../components/surfaces';
import { StudyBars } from '../features/science/Charts';
import {
  count,
  decimal,
  loadExperiments,
  matchedFeatures,
  modelLabel,
  percent,
} from '../features/science/data';
import science from '../features/science/holdout.generated.json';
import { featureLabel } from '../features/science/labels';

export function Experiments() {
  const { t, language } = useAppearance();
  const c = useCopy();
  const ap = c(['Mean development-block AP', 'متوسط AP عبر كتل التطوير']);
  return (
    <>
      <PageHeader
        title={t('experiments')}
        description={t('experimentsDescription')}
      />
      <Resource load={loadExperiments}>
        {({ experiments, dataset }) => {
          const selected = experiments.selected.find(
            (row) => row.ap_rank === 1,
          );
          const pairs = matchedFeatures(experiments.baseline);
          const improved = pairs.filter(
            (row) => row.engineered > row.original,
          ).length;
          const modelHeading = c(['Model', 'النموذج']);
          const originalLabel = c(['Original', 'الأصلية']);
          const engineeredLabel = c(['Engineered', 'المشتقة']);
          return (
            <>
              <div className="metric-grid">
                <MetricCard
                  label={c([
                    'Successful training fits',
                    'عمليات التدريب الناجحة',
                  ])}
                  value={count(experiments.successful_fits)}
                />
                <MetricCard
                  label={c(['Learned models', 'النماذج المدرّبة'])}
                  value={count(
                    experiments.selected.filter((row) => row.model !== 'dummy')
                      .length,
                  )}
                />
                {selected && (
                  <MetricCard
                    label={c(['Development blocks', 'كتل التطوير'])}
                    value={count(selected.successful_folds)}
                  />
                )}
                <MetricCard
                  label={c(['Baseline', 'خط الأساس'])}
                  value={
                    <bdi>
                      Dummy
                      <wbr />
                      Classifier
                    </bdi>
                  }
                />
              </div>
              <div className="content-grid">
                <StudyBars
                  horizontal
                  title={c(['Model comparison', 'مقارنة النماذج'])}
                  description={ap}
                  data={experiments.selected.map((row) => ({
                    label: modelLabel[row.model] ?? row.model,
                    value: row.average_precision_mean,
                  }))}
                  series={[
                    { key: 'value', label: ap, color: 'var(--chart-2)' },
                  ]}
                />
                <Card>
                  <SectionHeader
                    title={c(['Model selection', 'اختيار النموذج'])}
                  />
                  {selected && (
                    <Badge tone="success">
                      <bdi>{modelLabel[selected.model] ?? selected.model}</bdi>{' '}
                      · {c(['Selected', 'مختار'])}
                    </Badge>
                  )}
                  <p>
                    {c([
                      'Average precision (AP) summarizes precision as recall increases. It was the primary selection criterion because failures are uncommon.',
                      'يلخّص متوسط الإحكام (AP) الإحكام مع زيادة الاستدعاء. استُخدم معيارًا أساسيًا للاختيار لأن الأعطال نادرة.',
                    ])}
                  </p>
                  <p>
                    {c([
                      'Random Forest led mean block AP. Weighted XGBoost had higher recall at its default decision threshold, but lower mean block AP.',
                      'تصدّر Random Forest متوسط AP عبر الكتل. حقق XGBoost الموزون استدعاء أعلى عند عتبته الافتراضية، لكن متوسط AP له كان أقل.',
                    ])}
                  </p>
                </Card>
              </div>
              <Card>
                <Table
                  caption={c(['Development comparison', 'مقارنة التطوير'])}
                >
                  <thead>
                    <tr>
                      {[
                        modelHeading,
                        c(['Feature set', 'مجموعة الخصائص']),
                        ap,
                        'SD',
                        c(['Precision', 'الإحكام']),
                        c(['Recall', 'الاستدعاء']),
                        'F1',
                        'ROC-AUC',
                      ].map((name) => (
                        <th scope="col" key={name}>
                          {name}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {experiments.selected.map((row) => (
                      <tr
                        key={row.config_id}
                        className={
                          row.ap_rank === 1 ? 'selected-study' : undefined
                        }
                      >
                        <th scope="row">
                          <bdi>{modelLabel[row.model] ?? row.model}</bdi>
                          {row.ap_rank === 1 && (
                            <Badge tone="success">
                              {c(['Selected', 'مختار'])}
                            </Badge>
                          )}
                        </th>
                        <td>
                          {row.features === 'engineered'
                            ? engineeredLabel
                            : originalLabel}
                          {row.weighted && ' · ' + c(['Weighted', 'موزون'])}
                        </td>
                        <td>{decimal(row.average_precision_mean)}</td>
                        <td>{decimal(row.average_precision_std)}</td>
                        <td>{percent(row.failure_precision_mean)}</td>
                        <td>{percent(row.failure_recall_mean)}</td>
                        <td>{decimal(row.failure_f1_mean)}</td>
                        <td>{decimal(row.roc_auc_mean)}</td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card>
              <div className="content-grid">
                <Card>
                  <SectionHeader
                    title={c(['Feature engineering', 'هندسة الخصائص'])}
                  />
                  <dl className="formula-list">
                    <div>
                      <dt>{c(['Temperature difference', 'فرق الحرارة'])}</dt>
                      <dd>
                        {c([
                          'Process temperature − air temperature',
                          'حرارة العملية − حرارة الهواء',
                        ])}{' '}
                        <bdi>[K]</bdi>
                      </dd>
                    </div>
                    <div>
                      <dt>{c(['Mechanical power', 'القدرة الميكانيكية'])}</dt>
                      <dd>
                        {c([
                          'Torque × 2π × rotational speed / 60',
                          'عزم الدوران × 2π × سرعة الدوران / 60',
                        ])}{' '}
                        <bdi>[W]</bdi>
                      </dd>
                    </div>
                  </dl>
                  {pairs.length > 0 && (
                    <p>
                      {c([
                        'Engineered features improved development AP in',
                        'حسّنت الخصائص المشتقة متوسط AP في التطوير في',
                      ])}{' '}
                      <bdi>
                        {improved}/{pairs.length}
                      </bdi>{' '}
                      {c([
                        'matched baseline comparisons.',
                        'مقارنات متطابقة لخط الأساس.',
                      ])}
                    </p>
                  )}
                </Card>
                {pairs.length ? (
                  <StudyBars
                    horizontal
                    height={320}
                    title={c([
                      'Original vs. engineered inputs',
                      'المدخلات الأصلية والمشتقة',
                    ])}
                    description={c([
                      'Mean AP for matched configurations. W denotes a weighted fit.',
                      'متوسط AP للإعدادات المتطابقة. يرمز W إلى التدريب الموزون.',
                    ])}
                    data={pairs.map((row) => ({
                      original: row.original,
                      engineered: row.engineered,
                      label:
                        (modelLabel[row.model] ?? row.model) +
                        (row.weighted ? ' · W' : ''),
                    }))}
                    series={[
                      {
                        key: 'original',
                        label: originalLabel,
                        color: 'var(--chart-1)',
                      },
                      {
                        key: 'engineered',
                        label: engineeredLabel,
                        color: 'var(--chart-2)',
                      },
                    ]}
                  />
                ) : (
                  <Card>
                    <EmptyState
                      title={c([
                        'No matched comparisons available',
                        'لا توجد مقارنات متطابقة متاحة',
                      ])}
                    />
                  </Card>
                )}
              </div>
              <Card>
                <SectionHeader
                  title={c(['Validation sensitivity', 'حساسية التحقق'])}
                  description={c([
                    'The gaps refer to file rows. Row order is not a verified time series and this is not prospective validation.',
                    'تشير الفجوات إلى صفوف الملف. ترتيب الصفوف ليس سلسلة زمنية موثقة، وهذا التحليل ليس تحققًا استباقيًا.',
                  ])}
                />
                <Table
                  caption={c([
                    'Development average precision by split',
                    'متوسط AP في التطوير بحسب التقسيم',
                  ])}
                >
                  <thead>
                    <tr>
                      {[
                        modelHeading,
                        c(['Contiguous', 'كتل متجاورة']),
                        c(['Gap 100', 'فجوة 100']),
                        c(['Gap 500', 'فجوة 500']),
                        c(['Stratified', 'طبقي']),
                      ].map((label) => (
                        <th scope="col" key={label}>
                          {label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {science.sensitivity.map((row) => {
                      const primary = experiments.selected.find(
                        (model) => model.model === row.model,
                      );
                      return (
                        <tr key={row.model}>
                          <th scope="row">
                            <bdi>{modelLabel[row.model] ?? row.model}</bdi>
                          </th>
                          <td>
                            {primary
                              ? decimal(primary.average_precision_mean)
                              : '—'}
                          </td>
                          <td>{decimal(row.gap100)}</td>
                          <td>{decimal(row.gap500)}</td>
                          <td>{decimal(row.stratified)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </Table>
              </Card>
              <div className="content-grid">
                <Card>
                  <SectionHeader
                    title={c(['Dataset distribution', 'توزيع البيانات'])}
                    description={c([
                      'Aggregate exploration of the synthetic dataset.',
                      'استكشاف إجمالي لمجموعة البيانات الاصطناعية.',
                    ])}
                  />
                  <dl className="model-facts">
                    {dataset.target_distribution.map((row) => (
                      <div key={row.label}>
                        <dt>
                          {row.label === 1
                            ? c(['Failure', 'عطل'])
                            : c(['Normal', 'عادي'])}
                        </dt>
                        <dd>
                          <bdi>
                            {count(row.records)} · {percent(row.share)}
                          </bdi>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <Table
                    caption={c([
                      'Product type distribution',
                      'توزيع أنواع المنتجات',
                    ])}
                  >
                    <thead>
                      <tr>
                        <th scope="col">{t('type')}</th>
                        <th scope="col">{c(['Observations', 'المشاهدات'])}</th>
                        <th scope="col">
                          {c(['Failure share', 'نسبة الأعطال'])}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {dataset.failure_by_type.map((row) => (
                        <tr key={row.product_type}>
                          <th scope="row">{row.product_type}</th>
                          <td>{count(row.records)}</td>
                          <td>
                            <bdi>{percent(row.failure_rate)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </Card>
                <Card>
                  <SectionHeader
                    title={c(['Operational patterns', 'أنماط التشغيل'])}
                  />
                  <p>
                    {c([
                      'Speed and torque show a negative Pearson correlation of',
                      'تُظهر سرعة الدوران والعزم ارتباط بيرسون سالبًا قدره',
                    ])}{' '}
                    <bdi>{decimal(science.speedTorqueCorrelation)}</bdi>.
                  </p>
                  <Table
                    caption={c([
                      'Tool wear and temperature difference bands',
                      'فئات تآكل الأداة وفرق الحرارة',
                    ])}
                  >
                    <thead>
                      <tr>
                        <th scope="col">{t('measurement')}</th>
                        <th scope="col">{c(['Band', 'الفئة'])}</th>
                        <th scope="col">
                          {c(['Failure share', 'نسبة الأعطال'])}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {science.bands.map((row) => (
                        <tr key={row.measurement + row.band}>
                          <td>{c(featureLabel(row.measurement))}</td>
                          <td dir="ltr">{row.band.replaceAll('inf', '∞')}</td>
                          <td>
                            <bdi>{percent(row.rate)}</bdi>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                  <p className="ui-muted">
                    {language === 'ar'
                      ? 'الفئات تلخّص الارتباطات داخل البيانات الاصطناعية.'
                      : 'These bands describe associations within the synthetic data.'}
                  </p>
                </Card>
              </div>
            </>
          );
        }}
      </Resource>
    </>
  );
}
