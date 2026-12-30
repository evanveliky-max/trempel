import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { useLoad } from '../../app/useLoad';
import { totalCents } from '../../domain/picks';
import { likedIds } from '../../domain/reactions';
import type { Outfit } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { useApp } from '../../state/store';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { LoadingImage } from '../../ui/LoadingImage';
import { LoadState } from '../../ui/LoadState';
import { inOneColumn, maxWidthOf } from '../../ui/flatLay';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';
import { showToast } from '../../ui/Toast';

export function LikedTab() {
  const { t, i18n } = useTranslation(['profile', 'common']);
  const api = useApi();
  const { reactions, react } = useApp();
  const tryOnOutfit = useTryOnOutfit();
  const locale = i18n.language;
  const liked = likedIds(reactions).reverse(); // the newest first
  // Likes only leave this page or come back to it, so one question is enough.
  const [asked] = useState(liked);
  const loaded = useLoad(locale, async (signal) =>
    asked.length > 0 ? (await api.getByIds({ locale, productIds: [], outfitIds: asked }, signal)).outfits : [],
  );
  const [open, setOpen] = useState<Outfit | null>(null);

  if (loaded.state !== 'ready') {
    const skeleton = asked.length > 0 && (
      <div className="grid grid-cols-2 gap-2.5">
        {asked.slice(0, 6).map((id) => (
          <LikedSkeleton key={id} />
        ))}
      </div>
    );
    return <LoadState state={loaded.state} onRetry={loaded.retry} skeleton={skeleton || undefined} />;
  }
  const outfits = liked.flatMap((id) => loaded.data.find((o) => o.id === id) ?? []);
  if (outfits.length === 0)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <Icon name="heart" size={40} stroke={1.6} className="text-muted" />
        <div className="flex flex-col gap-1.5">
          <h2 className="text-lg/6 font-semibold">{t('nothingLiked')}</h2>
          <p className="text-base/[23px] text-muted">{t('howToLike')}</p>
        </div>
        <LinkButton to="/" look="primary">
          {t('openFeed')}
        </LinkButton>
      </div>
    );

  const remove = (id: string) => {
    react(id, 'like');
    showToast(t('noLongerLiked'), {
      label: t('common:undo'),
      run: () => {
        if (useApp.getState().reactions[id] !== 'like') react(id, 'like');
      },
    });
  };

  return (
    <>
      <ul className="grid grid-cols-2 gap-2.5">
        {outfits.map((outfit) => (
          <li key={outfit.id} className="relative min-w-0 rounded-[22px] bg-surface">
            <button type="button" aria-haspopup="dialog" onClick={() => setOpen(outfit)} className="block w-full rounded-[22px] p-1.5 text-left">
              {outfit.photo ? (
                <span className="relative block">
                  <LoadingImage hanger={56} src={outfit.photo.url} alt="" className="aspect-3/4 w-full rounded-2xl object-cover" />
                </span>
              ) : (
                <span className="grid aspect-3/4 auto-rows-[minmax(0,1fr)] grid-cols-2 gap-2 rounded-2xl bg-photo px-4 pt-11 pb-3.5">
                  {outfit.products.map((p, i) => (
                    <span key={p.id} className={`relative grid min-h-0 min-w-0 place-items-center ${inOneColumn(i, outfit.products.length) ? 'col-span-2' : ''}`}>
                      <LoadingImage hanger={32} src={p.image.url} alt="" className="h-full min-h-0 object-contain" style={{ maxWidth: maxWidthOf(p, inOneColumn(i, outfit.products.length)) }} />
                    </span>
                  ))}
                </span>
              )}
              <span className="block px-1.5 pt-2.5 pb-1.5">
                <span className="block truncate text-[15px]/5 font-medium">{outfit.title}</span>{' '}
                <span className="block text-[15px]/5 text-muted">{formatPrice(totalCents(outfit.products), locale)}</span>
              </span>
            </button>
            <IconButton
              icon="heart"
              iconSize={18}
              filled
              label={t('unlike', { title: outfit.title })}
              onClick={() => remove(outfit.id)}
              className="pill-36 absolute top-2 right-2 rounded-full bg-bg"
            />
          </li>
        ))}
      </ul>
      {open && <OutfitItemsSheet outfit={open} highlightId={null} onClose={() => setOpen(null)} onTryOn={() => tryOnOutfit(open.products.map((p) => p.id))} />}
    </>
  );
}

/** The empty shape of a liked outfit, of the same size. */
function LikedSkeleton() {
  return (
    <div className="rounded-[22px] bg-surface p-1.5">
      <div className="aspect-3/4 skeleton rounded-2xl" />
      <div className="box-border flex h-14 flex-col justify-around px-1.5 pt-2.5 pb-1.5">
        <div className="h-3.5 w-4/5 skeleton rounded-full" />
        <div className="h-3 w-1/4 skeleton rounded-full" />
      </div>
    </div>
  );
}
