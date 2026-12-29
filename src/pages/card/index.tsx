import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function CardPage() {
  const { t } = useTranslation();
  return <Shell header={<PageHeader title={t('title.card')} back="/profile?tab=data" />} />;
}
