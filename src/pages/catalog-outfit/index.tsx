import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function CatalogOutfitPage() {
  const { t } = useTranslation();
  return <Shell wide header={<PageHeader title={t('title.catalog')} back="/chat/current" />} />;
}
