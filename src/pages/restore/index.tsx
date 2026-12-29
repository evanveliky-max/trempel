import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function RestorePage() {
  const { t } = useTranslation();
  return <Shell header={<PageHeader title={t('title.restore')} back="/profile?tab=data" />} />;
}
