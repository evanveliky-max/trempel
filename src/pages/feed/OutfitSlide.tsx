import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import type { Outfit, Reaction } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { Icon } from '../../ui/Icon';
import { FlatLay } from './FlatLay';
import { WornOutfit } from './WornOutfit';

interface Props {
  outfit: Outfit;
  reaction: Reaction | undefined;
  onReact(reaction: Reaction): void;
  /** productId: the tapped item, null for the whole outfit. */
  onShowItems(productId: string | null): void;
}

export function OutfitSlide({ outfit, reaction, onReact, onShowItems }: Props) {
  const { t, i18n } = useTranslation(['feed', 'common']);
  const { title, products, photo } = outfit;
  const price = formatPrice(totalCents(products), i18n.language);
  const count = products.length;

  const reactButton = (kind: Reaction) => (
    <button
      type="button"
      aria-pressed={reaction === kind}
      aria-label={t(kind === 'like' ? 'more' : 'less')}
      onClick={() => onReact(kind)}
      className="grid size-11 place-items-center rounded-full bg-surface"
    >
      <Icon name={kind === 'like' ? 'heart' : 'dislike'} size={20} stroke={1.9} filled={reaction === kind} />
    </button>
  );

  return (
    <section aria-label={t('outfit', { title, price })} className="flex h-full snap-start snap-always flex-col bg-bg">
      <div className="relative min-h-0 flex-1 overflow-hidden rounded-b-[26px] bg-photo">
        {photo ? <WornOutfit photo={photo} products={products} onPick={onShowItems} /> : <FlatLay products={products} onPick={onShowItems} />}
        <div className="absolute right-3 bottom-3 flex flex-col gap-2.5">
          {reactButton('like')}
          {reactButton('dislike')}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onShowItems(null)}
        className="box-border flex h-15 w-full shrink-0 items-center gap-3 px-5 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px]/5 font-medium">{title}</span>
          <span className="flex items-center gap-1.5 text-[13px]/[18px] text-muted">
            {t('common:items', { count })}
            <Icon name="chevronUp" size={14} />
          </span>
        </span>
        <span className="shrink-0 text-lg font-semibold">{price}</span>
        <span className="sr-only">{t('showItems')}</span>
      </button>
    </section>
  );
}
