import { useLayoutEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { BottomNav } from '../../app/BottomNav';
import { PersonMenu } from '../../app/PersonMenu';
import { useLoad } from '../../app/useLoad';
import { audienceOf } from '../../domain/people';
import type { Outfit } from '../../domain/types';
import { useApp } from '../../state/store';
import { LoadState } from '../../ui/LoadState';
import { Deck } from './Deck';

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
        {feed.state === 'ready' ? <FeedDeck key={`${locale} ${audience}`} outfits={feed.data} /> : <LoadState state={feed.state} onRetry={feed.retry} />}
        <div className="absolute right-3 top-[calc(12px+env(safe-area-inset-top))]">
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

function FeedDeck({ outfits }: { outfits: Outfit[] }) {
  const [nudge] = useState(() => !nudged);
  useLayoutEffect(() => {
    nudged = true;
  }, []);
  return <Deck outfits={outfits} startId={lastShownId} nudge={nudge} onShown={(id) => (lastShownId = id)} />;
}
