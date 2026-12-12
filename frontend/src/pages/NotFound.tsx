import { Link } from 'react-router';
import { useAppearance } from '../app/appearance-context';
import { PageHeader } from '../components/surfaces';

export function NotFound() {
  const { t } = useAppearance();
  return (
    <>
      <PageHeader
        title={t('notFound')}
        description={t('notFoundDescription')}
      />
      <Link to="/" className="ui-button ui-button--primary">
        {t('backHome')}
      </Link>
    </>
  );
}
