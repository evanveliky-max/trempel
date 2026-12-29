import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { useLoad } from '../../app/useLoad';
import { totalCents } from '../../domain/picks';
import type { Outfit } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { useApp } from '../../state/store';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { LoadState } from '../../ui/LoadState';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';
import { showToast } from '../../ui/Toast';

export function LikedTab() {
  const { t, i18n } = useTranslation(['profile', 'common']);
  const api = useApi();
  const { reactions, react } = useApp();
  const tryOnOutfit = useTryOnOutfit();
  const locale = i18n.language;
  /** The newest first: a new like goes to the end of the saved list. */
  const liked = Object.keys(reactions).filter((id) => reactions[id] === 'like').reverse();
  // Likes only leave this page or come back to it, so one question is enough.
  const [asked] = useState(liked);
  const loaded = useLoad(locale, async (signal) =>
    asked.length > 0 ? (await api.getByIds({ locale, productIds: [], outfitIds: asked }, signal)).outfits : [],
  );
  const [open, setOpen] = useState<Outfit | null>(null);

  if (loaded.state !== 'ready') return <LoadState state={loaded.state} onRetry={loaded.retry} />;
  const outfits = liked.flatMap((id) => loaded.data.find((o) => o.id === id) ?? []);
  if (outfits.length === 0)
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
        <Icon name="heart" size={40} stroke={1.6} className="text-muted" />
        <div className="flex flex-col gap-1.5">
          <h2 className="text-[19px]/6 font-semibold">{t('nothingLiked')}</h2>
          <p className="text-base/[23px] text-[#d4d4d8]">{t('howToLike')}</p>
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
      <ul className="grid grid-cols-2 gap-3">
        {outfits.map((outfit) => (
          <li key={outfit.id} className="relative min-w-0 rounded-[20px] bg-sheet">
            <button type="button" aria-haspopup="dialog" onClick={() => setOpen(outfit)} className="block w-full rounded-[20px] text-left">
              <span
                className="grid h-54 place-items-center overflow-hidden rounded-t-[20px]"
                style={{ background: outfit.figure ? `rgb(${outfit.figure.background.join(' ')})` : 'var(--color-photo)' }}
              >
                {outfit.figure && <img src={outfit.figure.url} alt="" className="h-[193px]" />}
              </span>
              <span className="block px-3 py-2.5">
                <span className="block truncate text-base/[21px] font-medium">{outfit.title}</span>{' '}
                <span className="block text-[17px]/[22px] font-semibold">{formatPrice(totalCents(outfit.products), locale)}</span>
              </span>
            </button>
            <IconButton
              icon="heart"
              iconSize={22}
              filled
              label={t('unlike', { title: outfit.title })}
              onClick={() => remove(outfit.id)}
              className="absolute top-2 right-2 rounded-full bg-bg text-white"
            />
          </li>
        ))}
      </ul>
      {open && <OutfitItemsSheet outfit={open} highlightId={null} onClose={() => setOpen(null)} onTryOn={() => tryOnOutfit(open.products.map((p) => p.id))} />}
    </>
  );
}
