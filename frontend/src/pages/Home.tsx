import {
  Activity,
  ArrowUpRight,
  Database,
  Gauge,
  GraduationCap,
  Layers,
  Settings,
  ShieldCheck,
  Workflow,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAppearance } from '../app/appearance-context';
import { useCopy } from '../app/page-copy';
import { Resource } from '../components/Resource';
import { Card, MetricCard, SectionHeader } from '../components/surfaces';
import { count, decimal, loadHome, modelLabel } from '../features/science/data';

const steps = [
  {
    icon: Settings,
    copy: ['Enter operating measurements', 'أدخل قياسات التشغيل'],
  },
  {
    icon: Layers,
    copy: ['Validate and transform inputs', 'تحقّق من المدخلات وحوّلها'],
  },
  {
    icon: Workflow,
    copy: ['Run the trained Random Forest', 'شغّل نموذج Random Forest المدرّب'],
  },
  {
    icon: Gauge,
    copy: ['Review the class and failure score', 'راجع التصنيف ودرجة العطل'],
  },
] as const;

export function Home() {
  const { t } = useAppearance();
  const c = useCopy();
  return (
    <>
      <header className="industrial-hero">
        <div className="industrial-hero-copy">
          <p className="hero-brand">
            <span dir="ltr">PredictAI</span>
            {c([
              'Predictive maintenance with machine learning',
              'صيانة تنبؤية بتعلّم الآلة',
            ])}
          </p>
          <h1>{t('tagline')}</h1>
          <p>
            {c([
              'Classify machine failure conditions using operational measurements and a trained Random Forest model.',
              'صنّف حالات أعطال الآلات باستخدام قياسات التشغيل ونموذج Random Forest مدرّب.',
            ])}
          </p>
          <div className="page-actions">
            <Link className="ui-button hero-primary" to="/prediction">
              <Activity size={16} aria-hidden="true" />
              {c(['Start prediction', 'ابدأ التنبؤ'])}
            </Link>
            <Link className="ui-button hero-secondary" to="/results">
              {c(['Explore results', 'استكشف النتائج'])}
              <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </div>
          <ul className="hero-meta">
            <li>
              <Database size={14} aria-hidden="true" />
              {c(['AI4I 2020 dataset', 'بيانات AI4I 2020'])}
            </li>
            <li>
              <ShieldCheck size={14} aria-hidden="true" />
              {c(['Frozen, verified model', 'نموذج ثابت وموثّق'])}
            </li>
            <li>
              <GraduationCap size={14} aria-hidden="true" />
              {c(['Educational use', 'للاستخدام التعليمي'])}
            </li>
          </ul>
        </div>
        <div className="hero-visual">
          <div className="hero-visual-bar" aria-hidden="true" dir="ltr">
            <span>
              <i />
              <i />
              <i />
            </span>
            <span>cnc-cell · AI4I 2020</span>
            <span>random-forest</span>
          </div>
          <img
            src={import.meta.env.BASE_URL + 'cnc-cell.svg'}
            alt=""
            width="760"
            height="455"
          />
        </div>
      </header>
      <Resource load={loadHome}>
        {({ dataset, experiments, frozen, model }) => (
          <>
            <div className="metric-grid">
              <MetricCard
                label={c(['Dataset observations', 'مشاهدات البيانات'])}
                value={count(dataset.checks.rows)}
              />
              <MetricCard
                label={c(['Learned approaches', 'الأساليب المدرّبة'])}
                value={count(
                  experiments.selected.filter((row) => row.model !== 'dummy')
                    .length,
                )}
              />
              <MetricCard
                label={c([
                  'Successful training fits',
                  'عمليات التدريب الناجحة',
                ])}
                value={count(experiments.successful_fits)}
              />
              <MetricCard
                label={c([
                  'Internal holdout ROC-AUC',
                  'قيمة ROC-AUC للتقييم المحجوز',
                ])}
                value={decimal(frozen.roc_auc)}
              />
            </div>
            <Card className="model-overview">
              <SectionHeader
                title={t('modelTitle')}
                description={t('modelDescription')}
              />
              <dl className="model-facts">
                <div>
                  <dt>{c(['Selected model', 'النموذج المختار'])}</dt>
                  <dd>
                    <bdi>{modelLabel[model.model] ?? model.model}</bdi>
                  </dd>
                </div>
                <div>
                  <dt>{c(['Original inputs', 'المدخلات الأصلية'])}</dt>
                  <dd>{count(model.input_features.length)}</dd>
                </div>
                <div>
                  <dt>{c(['Engineered features', 'الخصائص المشتقة'])}</dt>
                  <dd>
                    {count(Object.keys(model.engineered_features).length)}
                  </dd>
                </div>
                <div>
                  <dt>{c(['Frozen threshold', 'العتبة الثابتة'])}</dt>
                  <dd>{decimal(model.decision_threshold, 2)}</dd>
                </div>
              </dl>
            </Card>
          </>
        )}
      </Resource>
      <Card>
        <SectionHeader title={c(['How it works', 'كيف يعمل'])} />
        <ol className="workflow-grid">
          {steps.map(({ icon: Icon, copy }) => (
            <li key={copy[0]}>
              <Icon size={18} aria-hidden="true" />
              <span>{c(copy)}</span>
            </li>
          ))}
        </ol>
      </Card>
      <div className="content-grid">
        <Card>
          <SectionHeader
            title={c([
              'From disruption to classification',
              'من اضطراب التشغيل إلى التصنيف',
            ])}
            description={c([
              'Machine faults can interrupt production. PredictAI studies how operating patterns can help distinguish recorded failure from normal observations.',
              'قد تعطل أعطال الآلات الإنتاج. يدرس PredictAI كيف تميّز أنماط التشغيل بين حالات العطل المسجلة والمشاهدات العادية.',
            ])}
          />
        </Card>
        <Card>
          <SectionHeader
            title={c(['Educational scope', 'النطاق التعليمي'])}
            description={t('modelLimit')}
          />
          <Link className="ui-link" to="/about">
            {t('about')}
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        </Card>
      </div>
    </>
  );
}
