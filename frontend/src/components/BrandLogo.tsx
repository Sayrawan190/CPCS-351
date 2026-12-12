import { Link } from 'react-router';
import { useAppearance } from '../app/appearance-context';

export function BrandLogo() {
  const { t } = useAppearance();
  return (
    <Link to="/" className="brand">
      <img
        src={import.meta.env.BASE_URL + 'predictai.svg'}
        alt=""
        width="30"
        height="30"
      />
      <span className="brand-copy">
        <strong dir="ltr">PredictAI</strong>
        <span>{t('tagline')}</span>
      </span>
    </Link>
  );
}
