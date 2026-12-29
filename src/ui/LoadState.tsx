import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Icon } from './Icon';

/** What a page shows instead of its data. */
export function LoadState({ state, onRetry }: { state: 'loading' | 'error'; onRetry(): void }) {
  const { t } = useTranslation();
  if (state === 'loading')
    return (
      <div role="status" aria-label={t('loading')} className="grid flex-1 place-items-center p-10 text-muted">
        <Icon name="spinner" stroke={2.4} className="motion-safe:animate-spin" />
      </div>
    );
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center text-[17px]/6">
      {t('loadError')}
      <Button onClick={onRetry}>{t('tryAgain')}</Button>
    </div>
  );
}
