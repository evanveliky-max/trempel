import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function NewPersonPage() {
  const { t } = useTranslation();
  return <Shell header={<PageHeader title={t('title.newPerson')} back="/profile" />} />;
}
