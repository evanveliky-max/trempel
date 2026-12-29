import { useTranslation } from 'react-i18next';
import { BottomNav } from '../../app/BottomNav';
import { PersonMenu } from '../../app/PersonMenu';

export function FeedPage() {
  const { t } = useTranslation();
  return (
    <div className="flex h-dvh flex-col">
      <main className="relative mx-auto min-h-0 w-full max-w-[520px] flex-1">
        <h1 className="sr-only">{t('title.feed')}</h1>
        <div className="absolute top-3 right-3">
          <PersonMenu large />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
