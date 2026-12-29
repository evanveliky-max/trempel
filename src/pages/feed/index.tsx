import { useLayoutEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { BottomNav } from '../../app/BottomNav';
import { PersonMenu } from '../../app/PersonMenu';
import { useLoad } from '../../app/useLoad';
import { audienceOf } from '../../domain/people';
import type { Outfit } from '../../domain/types';
import { useApp } from '../../state/store';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { Icon } from '../../ui/Icon';
import { LoadState } from '../../ui/LoadState';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';
import { AskBar } from './AskBar';
import { OutfitSlide } from './OutfitSlide';

export function FeedPage() {
  const { t, i18n } = useTranslation(['feed', 'common']);
  const api = useApi();
  const audience = useApp((s) => audienceOf((s.people.find((p) => p.id === s.activePersonId) ?? s.people[0]!).style));
  const locale = i18n.language;
  const feed = useLoad(`${locale} ${audience}`, (signal) => {
    // Read now, not followed: a dislike must not reorder the feed under the finger.
    const dislikedIds = Object.entries(useApp.getState().reactions).flatMap(([id, r]) => (r === 'dislike' ? [id] : []));
    return api.getFeed({ locale, audience, dislikedIds }, signal);
  });

  return (
    <div className="flex h-dvh flex-col">
      <main className="relative mx-auto flex min-h-0 w-full max-w-[520px] flex-1 flex-col overflow-hidden">
        <h1 className="sr-only">{t('common:title.feed')}</h1>
        {feed.state === 'ready' ? <Deck key={`${locale} ${audience}`} outfits={feed.data} /> : <LoadState state={feed.state} onRetry={feed.retry} />}
        <div className="absolute inset-x-3 top-[calc(12px+env(safe-area-inset-top))] flex gap-2">
          <AskBar />
          <PersonMenu large />
        </div>
      </main>
      <BottomNav />
    </div>
  );
}

/** The outfit on the screen, kept for a return from another page. */
let lastShownId: string | null = null;
let nudged = false;

function Deck({ outfits }: { outfits: Outfit[] }) {
  const { t } = useTranslation(['feed', 'common']);
  const { reactions, react } = useApp();
  const tryOnOutfit = useTryOnOutfit();
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(() => Math.max(0, outfits.findIndex((o) => o.id === lastShownId)));
  const [sheet, setSheet] = useState<{ outfit: Outfit; productId: string | null } | null>(null);
  const [nudge] = useState(() => !nudged && index === 0 && outfits.length > 1);
  const shown = outfits[index];

  const start = useRef(index);
  useLayoutEffect(() => {
    nudged = true;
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
          lastShownId = outfits[now]!.id;
        }}
        className="absolute inset-0 snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none]"
      >
        <div className={`h-full ${nudge ? 'animate-nudge' : ''}`}>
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
        className="absolute bottom-[82px] left-3 box-border flex h-11 items-center gap-[7px] rounded-[22px] border border-border bg-surface pr-3 pl-[13px] text-[15px] font-semibold"
      >
        <Icon name="wand" size={18} />
        {t('tryOn')}
        <span className="h-5 min-w-5 rounded-[10px] bg-primary text-center text-xs/5 text-on-primary">{shown.products.length}</span>
        <span className="sr-only">{t('tryOnPicked', { count: shown.products.length })}</span>
      </button>
      {sheet && <OutfitItemsSheet outfit={sheet.outfit} highlightId={sheet.productId} onClose={() => setSheet(null)} />}
    </>
  );
}
