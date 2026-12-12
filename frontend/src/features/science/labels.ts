import type { Bilingual } from '../../app/page-copy';

const features: Record<string, Bilingual> = {
  'Air temperature [K]': ['Air temperature [K]', 'حرارة الهواء [K]'],
  'Process temperature [K]': ['Process temperature [K]', 'حرارة العملية [K]'],
  'Rotational speed [rpm]': ['Speed [rpm]', 'سرعة الدوران [rpm]'],
  'Torque [Nm]': ['Torque [Nm]', 'العزم [Nm]'],
  'Tool wear [min]': ['Tool wear [min]', 'تآكل الأداة [min]'],
  'Temperature difference [K]': ['Temperature gap [K]', 'فرق الحرارة [K]'],
  'Mechanical power [W]': ['Power [W]', 'القدرة [W]'],
  Type_H: ['Type H', 'النوع H'],
  Type_L: ['Type L', 'النوع L'],
  Type_M: ['Type M', 'النوع M'],
};

export const featureLabel = (feature: string): Bilingual =>
  features[feature] ?? [feature, feature];
