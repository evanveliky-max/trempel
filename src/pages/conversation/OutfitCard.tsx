import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import { formatPrice } from '../../i18n/format';
import { useApp } from '../../state/store';
import { withNextOutfit, type OutfitMessage } from '../../state/thread';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { Button, LinkButton } from '../../ui/Button';
import { FlatLay } from '../../ui/FlatLay';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { OutfitItemsSheet } from '../../ui/OutfitItemsSheet';

interface Props {
  message: OutfitMessage;
  /** The catalog shows the latest outfit of the chat only. */
  latest: boolean;
}

/** The outfits of one answer, one at a time. The one on the screen is the one that everything else is about. */
export function OutfitCard({ message: { id, outfit, variants }, latest }: Props) {
  const { t, i18n } = useTranslation(['chat', 'common']);
  const tryOnOutfit = useTryOnOutfit();
  const [tapped, setTapped] = useState<string | null>(null);
  const titleId = useId();
  const several = variants.length > 1;
  const go = (step: 1 | -1) => () => {
    const { thread, setThread } = useApp.getState();
    if (thread) setThread(withNextOutfit(thread, id, step));
  };
  const arrow = 'absolute top-1/2 -translate-y-1/2 pill-40 rounded-full bg-control';

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-3 rounded-[22px] bg-surface p-4">
      {/* Above the texts: they differ in length, and the arrows must stay under the finger. */}
      <div className="relative h-[clamp(200px,36svh,300px)]">
        <FlatLay products={outfit.products} onPick={setTapped} className="inset-x-11 inset-y-0" />
        {several && (
          <>
            <IconButton icon="chevronLeft" iconSize={19} label={t('previousOutfit')} onClick={go(-1)} className={`${arrow} -left-1.5`} />
            <IconButton icon="chevronRight" iconSize={19} label={t('nextOutfit')} onClick={go(1)} className={`${arrow} -right-1.5`} />
          </>
        )}
      </div>
      {several && (
        <div role="status" className="text-center text-sm/5 text-muted">
          {t('outfitOf', { n: variants.findIndex((o) => o.id === outfit.id) + 1, count: variants.length })}
        </div>
      )}
      <div className="flex items-start justify-between gap-3">
        <h2 id={titleId} className="min-w-0 text-[17px]/6 font-semibold">
          {outfit.title}
        </h2>
        <div className="shrink-0 text-[17px]/6 font-semibold">{formatPrice(totalCents(outfit.products), i18n.language)}</div>
      </div>
      {outfit.note && <p className="text-[15px]/[21px] text-muted">{outfit.note}</p>}
      <div className="flex flex-wrap gap-2 *:flex-1">
        <Button look="primary" onClick={() => tryOnOutfit(outfit.products.map((p) => p.id))}>
          <Icon name="wand" size={18} />
          {t('common:tryOn')}
        </Button>
        {latest && (
          <LinkButton to="/catalog/outfit" className="bg-control! whitespace-nowrap">
            {t('openInCatalog')}
          </LinkButton>
        )}
      </div>
      {tapped && <OutfitItemsSheet outfit={outfit} highlightId={tapped} onClose={() => setTapped(null)} />}
    </section>
  );
}
