import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from './Button';
import { Hanger } from './Hanger';

/** The other look, kept in reserve by the owner's wish: ?loading=skeleton, before the #, shows it. */
const withSkeletons = new URLSearchParams(location.search).get('loading') === 'skeleton';

interface Props {
  state: 'loading' | 'error';
  onRetry(): void;
  /** Empty shapes of the cards that are on their way, for the look in reserve. */
  skeleton?: ReactNode;
}

/** What a page shows instead of its data. */
export function LoadState({ state, onRetry, skeleton }: Props) {
  const { t } = useTranslation();
  const shapes = withSkeletons && skeleton;
  if (state === 'loading')
    return (
      <div role="status" aria-label={t('loading')} className={shapes ? '' : 'grid flex-1 place-items-center p-10 text-primary'}>
        {shapes || <Hanger size={84} />}
      </div>
    );
  return (
    <div role="alert" className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center text-[17px]/6">
      {t('loadError')}
      <Button onClick={onRetry}>{t('tryAgain')}</Button>
    </div>
  );
}
