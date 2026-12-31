import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { useApi } from '../../api/client';
import { BottomNav } from '../../app/BottomNav';
import { PersonMenu } from '../../app/PersonMenu';
import { useBack } from '../../app/useBack';
import { useLoad } from '../../app/useLoad';
import { likedIds } from '../../domain/reactions';
import { useApp } from '../../state/store';
import { Icon } from '../../ui/Icon';
import { LoadState } from '../../ui/LoadState';
import { Deck } from '../feed/Deck';

const LIKED = '/profile?tab=liked';

/** The liked outfits as in the feed, from the tapped one. */
export function LikedPage() {
  const { t, i18n } = useTranslation();
  const { id = null } = useParams();
  const api = useApi();
  const back = useBack(LIKED);
  const locale = i18n.language;
  // Read once: an outfit unliked here stays until the page is left, nothing moves under the finger.
  const [ids] = useState(() => likedIds(useApp.getState().reactions).reverse());
  const loaded = useLoad(locale, async (signal) => (await api.getByIds({ locale, productIds: [], outfitIds: ids }, signal)).outfits);

  return (
    <div className="flex h-dvh flex-col">
      <main className="relative mx-auto flex min-h-0 w-full max-w-[520px] flex-1 flex-col overflow-hidden">
        <h1 className="sr-only">{t('title.liked')}</h1>
        {loaded.state === 'ready' ? (
          <Deck outfits={ids.flatMap((liked) => loaded.data.find((o) => o.id === liked) ?? [])} startId={id} />
        ) : (
          <LoadState state={loaded.state} onRetry={loaded.retry} />
        )}
        <Link
          to={LIKED}
          aria-label={t('back')}
          onClick={(e) => {
            e.preventDefault();
            back();
          }}
          className="pill-40 absolute top-[calc(12px+env(safe-area-inset-top))] left-3 grid w-11 place-items-center rounded-full bg-surface"
        >
          <Icon name="back" size={19} />
        </Link>
        <div className="absolute top-[calc(12px+env(safe-area-inset-top))] right-3">
          <PersonMenu large />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
