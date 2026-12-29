import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function TryOnPage() {
  const { t } = useTranslation();
  return <Shell nav={false} header={<PageHeader title={t('title.tryOn')} back="/" />} />;
}
