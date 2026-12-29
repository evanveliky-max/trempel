import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouteError } from 'react-router';
import { Button } from '../ui/Button';
import { Shell } from './Shell';

/** In place of a page that broke. The tabs below lead to the other pages. */
export function ErrorPage() {
  const { t } = useTranslation();
  const error = useRouteError();
  useEffect(() => console.error(error), [error]);
  return (
    <Shell header={null}>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
        <h1 className="text-[21px]/[27px] font-semibold">{t('loadError')}</h1>
        <Button onClick={() => location.reload()}>{t('tryAgain')}</Button>
      </div>
    </Shell>
  );
}
