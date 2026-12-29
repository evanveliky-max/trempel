import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function ResultPage() {
  const { t } = useTranslation();
  return <Shell nav={false} header={<PageHeader title={t('title.result')} back="/try-on" />} />;
}
