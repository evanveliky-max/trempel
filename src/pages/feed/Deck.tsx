import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ShareButtons } from '../../app/ShareButtons';
import type { Outfit } from '../../domain/types';
import { useApp } from '../../state/store';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { Icon } from '../../ui/Icon';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';
import { OutfitSlide } from './OutfitSlide';

interface Props {
  outfits: Outfit[];
  /** The outfit shown first. */
  startId: string | null;
  /** Shows once, on the first outfit, that the outfits can be swiped. */
  nudge?: boolean;
  onShown?(id: string): void;
}

/** Outfits one below the other, one screen each: the feed, and the liked outfits. */
export function Deck({ outfits, startId, nudge = false, onShown }: Props) {
  const { t } = useTranslation(['feed', 'common']);
  const { reactions, react } = useApp();
  const tryOnOutfit = useTryOnOutfit();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(() => Math.max(0, outfits.findIndex((o) => o.id === startId)));
  const [sheet, setSheet] = useState<{ outfit: Outfit; productId: string | null } | null>(null);
  const [nudged] = useState(() => nudge && index === 0 && outfits.length > 1);
  const shown = outfits[index];

  const start = useRef(index);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = start.current * el.clientHeight;
  }, []);

  if (!shown) return <p className="grid flex-1 place-items-center p-10 text-center text-[17px]/6 text-muted">{t('empty')}</p>;

  return (
    <>
      <div
        ref={scroller}
        tabIndex={0}
        role="region"
        aria-label={t('outfits')}
        onScroll={(e) => {
          const { scrollTop, clientHeight } = e.currentTarget;
          const now = Math.min(outfits.length - 1, Math.max(0, Math.round(scrollTop / clientHeight)));
          setIndex(now);
          onShown?.(outfits[now]!.id);
        }}
        className="absolute inset-0 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none]"
      >
        <div className={`h-full ${nudged ? 'animate-nudge' : ''}`}>
          {outfits.map((outfit, i) => (
            <OutfitSlide
              key={outfit.id}
              outfit={outfit}
              reaction={reactions[outfit.id]}
              onShowItems={(productId) => setSheet({ outfit, productId })}
              onReact={(reaction) => {
                const moveOn = reaction === 'dislike' && reactions[outfit.id] !== 'dislike';
                react(outfit.id, reaction);
                if (!moveOn) return;
                const el = scroller.current!;
                const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
                el.scrollTo({ top: (i + 1) * el.clientHeight, behavior: still ? 'auto' : 'smooth' });
              }}
            />
          ))}
        </div>
      </div>
      <button
        type="button"
        onClick={() => tryOnOutfit(shown.products.map((p) => p.id))}
        className="absolute pill-40 bottom-[70px] left-2.5 flex items-center gap-2 rounded-full bg-primary pr-2.5 pl-3.5 text-[15px] font-medium text-on-primary"
      >
        <Icon name="wand" size={17} />
        {t('tryOn')}
        <span className="h-5 min-w-5 rounded-full bg-on-primary text-center text-xs/5 font-semibold text-primary">{shown.products.length}</span>
        <span className="sr-only">{t('tryOnPicked', { count: shown.products.length })}</span>
      </button>
      {sheet && (
        <OutfitItemsSheet
          outfit={sheet.outfit}
          highlightId={sheet.productId}
          onClose={() => setSheet(null)}
          footer={<ShareButtons title={sheet.outfit.title} products={sheet.outfit.products} photoUrl={sheet.outfit.photo?.url} />}
        />
      )}
    </>
  );
}
