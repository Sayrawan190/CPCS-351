import { ArrowUpRight, BrainCircuit, Code2, Cpu, Server } from 'lucide-react';
import { useAppearance } from '../app/appearance-context';
import { useCopy } from '../app/page-copy';
import { Resource } from '../components/Resource';
import { Card, PageHeader, SectionHeader } from '../components/surfaces';
import { count } from '../features/science/data';
import { api } from '../services/api';

const methodology = [
  ['Data acquisition', 'جمع البيانات'],
  ['Exploratory analysis', 'التحليل الاستكشافي'],
  ['Preprocessing', 'المعالجة المسبقة'],
  ['Literature review and model comparison', 'مراجعة الأدبيات ومقارنة النماذج'],
  ['Model training', 'تدريب النموذج'],
  ['Evaluation', 'التقييم'],
  ['Application integration', 'دمج التطبيق'],
] as const;

const layers = [
  {
    icon: Code2,
    title: 'React',
    text: [
      'Renders localized pages, validates form inputs, and displays results.',
      'يعرض الصفحات المترجمة ويتحقق من المدخلات ويعرض النتائج.',
    ],
  },
  {
    icon: Server,
    title: 'FastAPI REST API',
    text: [
      'Validates requests and serves verified evaluation summaries.',
      'يتحقق من الطلبات ويقدم ملخصات التقييم الموثقة.',
    ],
  },
  {
    icon: Cpu,
    title: ['Inference service', 'خدمة الاستدلال'],
    text: [
      'Loads the frozen artifact and applies the server-side threshold.',
      'يحمّل النموذج الثابت ويطبّق عتبة القرار على الخادم.',
    ],
  },
  {
    icon: BrainCircuit,
    title: 'Random Forest',
    text: [
      'Transforms the six operational inputs and returns a failure score.',
      'يحوّل مدخلات التشغيل الستة ويعيد درجة العطل.',
    ],
  },
] as const;

const references = [
  [
    'Matzka (2020) · Explainable Artificial Intelligence for Predictive Maintenance Applications',
    'https://doi.org/10.1109/AI4I49448.2020.00023',
  ],
  [
    'Breiman (2001) · Random Forests',
    'https://doi.org/10.1023/A:1010933404324',
  ],
  [
    'Cortes and Vapnik (1995) · Support-Vector Networks',
    'https://doi.org/10.1007/BF00994018',
  ],
  [
    'Chen and Guestrin (2016) · XGBoost',
    'https://doi.org/10.1145/2939672.2939785',
  ],
  [
    'Saito and Rehmsmeier (2015) · Precision–Recall and Imbalanced Datasets',
    'https://doi.org/10.1371/journal.pone.0118432',
  ],
] as const;

const objectives = [
  [
    'Investigate classification approaches for machine failure.',
    'دراسة أساليب تصنيف أعطال الآلات.',
  ],
  [
    'Train and evaluate models with development blocks and an internal holdout.',
    'تدريب النماذج وتقييمها باستخدام كتل التطوير ومجموعة تقييم داخلية محجوزة.',
  ],
  [
    'Demonstrate recorded-status classification in an interactive educational application.',
    'عرض تصنيف الحالة المسجلة عبر تطبيق تعليمي تفاعلي.',
  ],
] as const;

const limits = [
  [
    'Synthetic observations and class imbalance limit generalization.',
    'تحدّ المشاهدات الاصطناعية وعدم توازن الفئات من قابلية التعميم.',
  ],
  [
    'Internal holdout results are not external industrial validation.',
    'نتائج مجموعة التقييم الداخلية لا تمثّل تحققًا صناعيًا خارجيًا.',
  ],
  [
    'Failure scores are uncalibrated and do not estimate time until a future failure.',
    'درجات العطل غير معايرة ولا تقدّر الوقت المتبقي حتى حدوث عطل مستقبلي.',
  ],
  [
    'The prototype has not been validated for industrial production use.',
    'لم تُثبت صلاحية النموذج الأولي للاستخدام في الإنتاج الصناعي.',
  ],
] as const;

export function About() {
  const { t } = useAppearance();
  const c = useCopy();
  return (
    <>
      <PageHeader title={t('about')} description={t('aboutDescription')} />
      <Card className="editorial-intro">
        <SectionHeader
          title="PredictAI"
          description={c([
            'Industrial AI and predictive maintenance',
            'الذكاء الاصطناعي الصناعي والصيانة التنبؤية',
          ])}
        />
        <p className="ui-muted">{t('course')}</p>
        <ul className="scientific-list">
          {objectives.map((objective) => (
            <li key={objective[0]}>{c(objective)}</li>
          ))}
        </ul>
      </Card>
      <div className="content-grid">
        <Card>
          <SectionHeader
            title={t('dataset')}
            description="AI4I 2020 Predictive Maintenance Dataset"
          />
          <Resource load={api.dataInsights}>
            {({ checks }) => (
              <p>
                <bdi>{count(checks.rows)}</bdi>{' '}
                {c([
                  'synthetic observations for binary classification.',
                  'مشاهدة اصطناعية للتصنيف الثنائي.',
                ])}
              </p>
            )}
          </Resource>
          <p>
            {c([
              'UCI Machine Learning Repository. Licensed under CC BY 4.0.',
              'مستودع UCI لتعلّم الآلة. مرخّصة بموجب CC BY 4.0.',
            ])}
          </p>
          <a className="ui-link" href="https://doi.org/10.24432/C5HS5C">
            {t('source')}
            <ArrowUpRight size={16} aria-hidden="true" />
          </a>
        </Card>
        <Card>
          <SectionHeader
            title={c(['Scientific methodology', 'المنهجية العلمية'])}
          />
          <ol className="methodology">
            {methodology.map((step) => (
              <li key={step[0]}>{c(step)}</li>
            ))}
          </ol>
        </Card>
      </div>
      <Card>
        <SectionHeader title={c(['Software architecture', 'بنية البرمجيات'])} />
        <ol className="architecture-flow">
          {layers.map(({ icon: Icon, title, text }) => (
            <li key={typeof title === 'string' ? title : title[0]}>
              <Icon size={18} aria-hidden="true" />
              <strong>
                {typeof title === 'string' ? <bdi>{title}</bdi> : c(title)}
              </strong>
              <p>{c(text)}</p>
            </li>
          ))}
        </ol>
      </Card>
      <Card>
        <SectionHeader title={c(['Technology stack', 'التقنيات المستخدمة'])} />
        <ul className="technology-list">
          {[
            'Python',
            'scikit-learn',
            'Pandas',
            'XGBoost',
            'FastAPI',
            'React',
            'TypeScript',
            'Tailwind CSS',
            'Recharts',
          ].map((item) => (
            <li key={item}>
              <bdi>{item}</bdi>
            </li>
          ))}
        </ul>
      </Card>
      <div className="content-grid">
        <Card>
          <SectionHeader title={c(['References', 'المراجع'])} />
          <ul className="reference-list">
            {references.map(([citation, href]) => (
              <li key={href}>
                <a className="ui-link" href={href}>
                  <bdi lang="en">{citation}</bdi>
                </a>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <SectionHeader title={c(['Limitations', 'القيود'])} />
          <ul className="scientific-list">
            {limits.map((limit) => (
              <li key={limit[0]}>{c(limit)}</li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
