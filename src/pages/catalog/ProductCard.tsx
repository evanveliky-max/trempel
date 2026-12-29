import { useTranslation } from 'react-i18next';
import { MAX_PICKS } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { Icon } from '../../ui/Icon';
import { ShopLink } from '../../ui/ShopLink';

interface Props {
  product: Product;
  picked: boolean;
  /** No more products can be picked. */
  full: boolean;
  onToggle(): void;
}

export function ProductCard({ product, picked, full, onToggle }: Props) {
  const { t, i18n } = useTranslation('catalog');
  const blocked = full && !picked;
  return (
    <article aria-label={product.name} className={`flex min-w-0 flex-col rounded-[22px] border bg-surface p-1.5 pb-[7px] ${picked ? 'border-primary' : 'border-surface'}`}>
      <div className="relative aspect-[158/190] rounded-2xl bg-photo">
        <img src={product.image.url} alt="" className="absolute inset-0 box-border size-full object-contain p-4" />
        {picked && (
          <span className="absolute top-2 left-2 flex h-6.5 items-center gap-1 rounded-full bg-primary pr-2.5 pl-2 text-[13px] font-medium text-on-primary">
            <Icon name="check" size={13} stroke={2.6} />
            {t('picked')}
          </span>
        )}
      </div>
      <div className="flex-1 px-1.5 pt-2.5 pb-1.5">
        <div className="truncate text-[13px]/[17px] text-muted">{product.shopName}</div>
        <h2 className="truncate text-[15px]/5 font-medium">{product.name}</h2>
        <div className="text-sm/[19px] text-muted">{formatPrice(product.priceCents, i18n.language)}</div>
      </div>
      <div className="grid grid-cols-2">
        <ShopLink wide product={product} />
        <button
          type="button"
          aria-disabled={blocked || undefined}
          onClick={() => {
            if (!blocked) onToggle();
          }}
          className={`pill-36 flex min-w-0 items-center justify-center gap-1.5 rounded-2xl px-1 text-sm font-medium ${
            picked ? 'bg-control' : blocked ? 'bg-control text-muted' : 'bg-tint text-primary'
          }`}
        >
          {!picked && !blocked && <Icon name="bag" size={14} className="shrink-0" />}
          <span className="truncate">{picked ? t('remove') : blocked ? t('max', { max: MAX_PICKS }) : t('pick')}</span>
          <span className="sr-only"> {product.name}</span>
        </button>
      </div>
    </article>
  );
}
