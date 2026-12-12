import {
  AlertTriangle,
  CheckCircle2,
  CircleHelp,
  Inbox,
  Info,
  XCircle,
} from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { useAppearance } from '../app/appearance-context';
import { Button } from './controls';

export type Tone = 'neutral' | 'success' | 'warning' | 'failure' | 'info';
const icons = {
  neutral: CircleHelp,
  success: CheckCircle2,
  warning: AlertTriangle,
  failure: XCircle,
  info: Info,
};

export function Badge({
  tone = 'neutral',
  children,
}: PropsWithChildren<{ tone?: Tone }>) {
  return <span className={'ui-badge tone-' + tone}>{children}</span>;
}

export function StatusIndicator({
  tone,
  label,
}: {
  tone: Tone;
  label: string;
}) {
  const Icon = icons[tone];
  return (
    <Badge tone={tone}>
      <Icon size={15} aria-hidden="true" />
      {label}
    </Badge>
  );
}

export function Alert({
  tone = 'info',
  title,
  children,
  announce = false,
}: PropsWithChildren<{ tone?: Tone; title: string; announce?: boolean }>) {
  const Icon = icons[tone];
  return (
    <div
      className={'ui-alert tone-' + tone}
      role={announce ? 'alert' : undefined}
    >
      <Icon size={19} aria-hidden="true" />
      <div>
        <strong>{title}</strong>
        {children && <div>{children}</div>}
      </div>
    </div>
  );
}

export function LoadingState({ label }: { label?: string }) {
  const { t } = useAppearance();
  return (
    <div className="ui-state" role="status">
      <span className="ui-spinner" aria-hidden="true" />
      {label ?? t('loading')}
    </div>
  );
}

export function EmptyState({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  return (
    <div className="ui-state ui-empty">
      <Inbox size={24} aria-hidden="true" />
      <h2>{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function ErrorState({
  children,
  onRetry,
}: PropsWithChildren<{ onRetry?: () => void }>) {
  const { t } = useAppearance();
  return (
    <Alert tone="failure" title={t('error')} announce>
      {children}
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          {t('retry')}
        </Button>
      )}
    </Alert>
  );
}

export function Skeleton() {
  return (
    <div className="ui-skeleton" aria-hidden="true">
      <span />
      <span />
    </div>
  );
}
