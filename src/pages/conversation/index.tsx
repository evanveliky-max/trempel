import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';

export function ConversationPage() {
  const { t } = useTranslation();
  return <Shell header={<PageHeader title={t('title.chat')} back="/chat" />} />;
}
