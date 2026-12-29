import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import type { Outfit, Reaction } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { Icon } from '../../ui/Icon';
import { PriceTags } from './PriceTags';

interface Props {
  outfit: Outfit;
  reaction: Reaction | undefined;
  onReact(reaction: Reaction): void;
  /** productId: the tapped price tag, null for the whole outfit. */
  onShowItems(productId: string | null): void;
}

export function OutfitSlide({ outfit, reaction, onReact, onShowItems }: Props) {
  const { t, i18n } = useTranslation(['feed', 'common']);
  const { title, figure, products } = outfit;
  const price = formatPrice(totalCents(products), i18n.language);
  const count = products.length;

  const reactButton = (kind: Reaction) => (
    <button
      type="button"
      aria-pressed={reaction === kind}
      aria-label={t(kind === 'like' ? 'more' : 'less')}
      onClick={() => onReact(kind)}
      className={`grid size-13 place-items-center rounded-full ${reaction === kind ? 'bg-bg text-white' : 'bg-white text-bg'}`}
    >
      <Icon name={kind === 'like' ? 'heart' : 'dislike'} />
    </button>
  );

  return (
    <section aria-label={t('outfit', { title, price })} className="flex h-full snap-start snap-always flex-col bg-bg">
      <div
        className="relative min-h-0 flex-1 overflow-hidden rounded-b-3xl"
        style={{ background: figure ? `rgb(${figure.background.join(' ')})` : 'var(--color-photo)' }}
      >
        {figure && (
          <div className="absolute top-20 left-1/2 aspect-[220/624] h-[calc(100%-94px)] -translate-x-1/2">
            <img src={figure.url} alt={title} className="block size-full" />
            <PriceTags figure={figure} products={products} onPick={onShowItems} />
          </div>
        )}
        <div className="absolute right-3 bottom-4 flex flex-col gap-3">
          {reactButton('like')}
          {reactButton('dislike')}
        </div>
      </div>
      <button
        type="button"
        onClick={() => onShowItems(null)}
        className="box-border flex h-[62px] w-full shrink-0 items-center gap-3.5 px-4 text-left"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base/[21px] font-medium">{title}</span>
          <span className="flex items-center gap-1 text-sm/[19px] text-muted">
            {t('common:items', { count })}
            <Icon name="chevronUp" size={15} />
          </span>
        </span>
        <span className="shrink-0 text-2xl/[30px] font-semibold tracking-[-0.02em]">{price}</span>
        <span className="sr-only">{t('showItems')}</span>
      </button>
    </section>
  );
}
