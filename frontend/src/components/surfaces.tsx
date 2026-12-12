import { useId } from 'react';
import type { PropsWithChildren, ReactNode } from 'react';

export function Card({
  children,
  className = '',
}: PropsWithChildren<{ className?: string }>) {
  return <div className={'ui-card ' + className}>{children}</div>;
}

export function MetricCard({
  label,
  value,
  detail,
}: {
  label: string;
  value: ReactNode;
  detail?: string;
}) {
  return (
    <Card>
      <dl className="ui-metric">
        <dt>{label}</dt>
        <dd>{value}</dd>
        {detail && <dd className="ui-muted">{detail}</dd>}
      </dl>
    </Card>
  );
}

export function PageHeader({
  title,
  description,
  action,
  context,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  context?: ReactNode;
}) {
  return (
    <header className="ui-page-header">
      <div>
        {context}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </header>
  );
}

export function SectionHeader({
  title,
  description,
}: {
  title: string;
  description?: string;
}) {
  return (
    <header className="ui-section-header">
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </header>
  );
}

export function Table({
  caption,
  children,
}: PropsWithChildren<{ caption: string }>) {
  const id = useId();
  return (
    <div
      className="ui-table-scroll"
      role="region"
      aria-labelledby={id}
      tabIndex={0}
    >
      <table className="ui-table">
        <caption id={id}>{caption}</caption>
        {children}
      </table>
    </div>
  );
}

export function ChartContainer({
  title,
  description,
  children,
}: PropsWithChildren<{ title: string; description?: string }>) {
  const id = useId();
  return (
    <figure className="ui-card ui-chart" aria-labelledby={id}>
      <figcaption id={id}>
        <SectionHeader title={title} description={description} />
      </figcaption>
      {children}
    </figure>
  );
}
