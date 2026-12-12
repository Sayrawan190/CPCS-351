import { Info } from 'lucide-react';
import { useAppearance } from '../app/appearance-context';
import {
  Button,
  IconButton,
  InputField,
  NumericInput,
  SelectField,
} from '../components/controls';
import {
  Alert,
  Badge,
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
  StatusIndicator,
} from '../components/feedback';
import { Tabs, Tooltip } from '../components/interaction';
import {
  Card,
  ChartContainer,
  MetricCard,
  PageHeader,
  SectionHeader,
  Table,
} from '../components/surfaces';

const swatches = [
  '--accent',
  '--canvas',
  '--panel',
  '--surface',
  '--surface-raised',
  '--border',
  '--success',
  '--warning',
  '--failure',
  '--chart-1',
  '--chart-2',
  '--chart-3',
  '--chart-4',
];

export function ComponentPreview() {
  const { t } = useAppearance();
  return (
    <>
      <PageHeader title={t('preview')} description={t('previewDescription')} />
      <div className="content-grid">
        <Card>
          <SectionHeader title={t('typography')} />
          <h3>{t('homeTitle')}</h3>
          <p>{t('homeDescription')}</p>
          <p className="ui-muted">{t('modelLimit')}</p>
          <SectionHeader title={t('colors')} />
          <div className="preview-swatches" dir="ltr">
            {swatches.map((token) => (
              <div key={token} className="preview-swatch">
                <span style={{ background: 'var(' + token + ')' }} />
                <code>{token}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <SectionHeader title={t('controls')} />
          <div className="preview-row">
            <Button>{t('primary')}</Button>
            <Button variant="secondary">{t('secondary')}</Button>
            <Button disabled>{t('disabled')}</Button>
            <Button busy>{t('loading')}</Button>
            <Tooltip label={t('info')}>{t('tooltip')}</Tooltip>
            <IconButton label={t('info')} disabled>
              <Info size={18} aria-hidden="true" />
            </IconButton>
          </div>
          <Tabs
            label={t('controls')}
            items={[
              {
                id: 'overview',
                label: t('overview'),
                content: t('previewDescription'),
              },
              { id: 'details', label: t('details'), content: t('modelLimit') },
            ]}
          />
        </Card>
        <Card>
          <SectionHeader title={t('forms')} />
          <InputField label={t('label')} />
          <NumericInput
            label={t('temperature')}
            unit="K"
            error={t('badField')}
            step="any"
          />
          <SelectField label={t('type')} defaultValue="L">
            {['H', 'L', 'M'].map((type) => (
              <option key={type}>{type}</option>
            ))}
          </SelectField>
        </Card>
        <Card>
          <SectionHeader title={t('states')} />
          <div className="preview-row">
            <Badge>{t('info')}</Badge>
            <StatusIndicator label={t('ready')} tone="success" />
            <StatusIndicator label={t('unavailable')} tone="failure" />
          </div>
          <Alert tone="warning" title={t('warning')}>
            {t('warningText')}
          </Alert>
          <LoadingState />
          <Skeleton />
          <ErrorState>{t('checkFailed')}</ErrorState>
        </Card>
        <Card>
          <Table caption={t('table')}>
            <thead>
              <tr>
                <th scope="col">{t('measurement')}</th>
                <th scope="col">{t('unit')}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>{t('temperature')}</td>
                <td>
                  <bdi>K</bdi>
                </td>
              </tr>
            </tbody>
          </Table>
        </Card>
        <MetricCard
          label={t('measurement')}
          value="—"
          detail={t('unavailable')}
        />
        <ChartContainer title={t('chart')}>
          <EmptyState title={t('chartEmpty')} />
        </ChartContainer>
      </div>
    </>
  );
}
