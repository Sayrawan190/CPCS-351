import { api } from '../../services/api';

export const modelLabel: Record<string, string> = {
  random_forest: 'Random Forest',
  xgboost: 'XGBoost',
  svm: 'RBF SVM',
  dummy: 'DummyClassifier',
};

export const decimal = (number: number, digits = 3) =>
  new Intl.NumberFormat('en', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(number);
export const percent = (number: number) => decimal(number * 100, 2) + '%';
export const count = (number: number) =>
  new Intl.NumberFormat('en').format(number);

export async function loadHome() {
  const [dataset, experiments, holdout, model] = await Promise.all([
    api.dataInsights(),
    api.experiments(),
    api.metrics(),
    api.modelInfo(),
  ]);
  const frozen = holdout.results.find((row) => row.decision === 'deployment');
  if (!frozen || experiments.selected.length === 0)
    throw new Error('Incomplete project summaries.');
  return { dataset, experiments, frozen, model };
}

export async function loadResults() {
  const data = await api.metrics();
  const frozen = data.results.find((row) => row.decision === 'deployment');
  const baseline = data.results.find((row) => row.decision === 'default');
  if (!frozen || !baseline) throw new Error('Incomplete holdout results.');
  return { frozen, baseline };
}

export async function loadExperiments() {
  const [experiments, dataset] = await Promise.all([
    api.experiments(),
    api.dataInsights(),
  ]);
  if (
    !experiments.selected.length ||
    !dataset.target_distribution.length ||
    !dataset.failure_by_type.length
  ) {
    throw new Error('Incomplete development summaries.');
  }
  return { experiments, dataset };
}

type Baseline = Awaited<ReturnType<typeof api.experiments>>['baseline'];

export function matchedFeatures(baseline: Baseline) {
  return baseline.flatMap((original) => {
    if (original.features !== 'original' || original.model === 'dummy')
      return [];
    const variant = baseline.find(
      (row) =>
        row.model === original.model &&
        row.features === 'engineered' &&
        row.weighted === original.weighted,
    );
    return variant
      ? [
          {
            model: original.model,
            weighted: original.weighted,
            original: original.average_precision_mean,
            engineered: variant.average_precision_mean,
          },
        ]
      : [];
  });
}
