import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';

interface Props {
  state: 'loading' | 'error';
  onRetry(): void;
  /** Empty shapes of the cards that are on their way. Without them a hanger is drawn. */
  skeleton?: ReactNode;
}

/** What a page shows instead of its data. */
export function LoadState({ state, onRetry, skeleton }: Props) {
  const { t } = useTranslation();
  if (state === 'loading')
    return (
      <div role="status" aria-label={t('loading')} className={skeleton ? '' : 'grid flex-1 place-items-center p-10'}>
        {skeleton ?? <Hanger />}
      </div>
    );
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center text-[17px]/6">
      {t('loadError')}
      <Button onClick={onRetry}>{t('tryAgain')}</Button>
    </div>
  );
}

/** Draws itself in one line, again and again. Without motion it is simply there. */
function Hanger() {
  return (
    <svg viewBox="0 0 100 90" width={84} aria-hidden="true" className="fill-none stroke-primary stroke-5" strokeLinecap="round" strokeLinejoin="round">
      <path
        pathLength={1}
        strokeDasharray={1}
        className="animate-draw"
        d="M41 27a9 9 0 1 1 13 8c-3 2-4 4-4 8L88 66c5 3 3 9-3 9H15c-6 0-8-6-3-9L50 43"
      />
    </svg>
  );
}
