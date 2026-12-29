import { useTranslation } from 'react-i18next';
import { MAX_PICKS } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { ProductThumb } from '../../ui/ProductThumb';
import { ShopLink } from '../../ui/ShopLink';

interface Props {
  product: Product;
  picked: boolean;
  /** No more products can be picked. */
  full: boolean;
  onToggle(): void;
  /** A little lower picture, for an outfit. */
  low?: boolean;
}

export function ProductCard({ product, picked, full, onToggle, low = false }: Props) {
  const { t, i18n } = useTranslation('catalog');
  const blocked = full && !picked;
  return (
    <article aria-label={product.name} className="flex min-w-0 flex-col gap-2.5">
      <div className={`grid place-items-center rounded-2xl bg-photo ${low ? 'h-53' : 'h-56'}`}>
        <ProductThumb product={product} size={{ w: 130, h: low ? 190 : 200 }} />
      </div>
      <div className="flex-1">
        <div className="text-[15px]/5 text-muted">{product.shopName}</div>
        <h2 className="text-[17px]/[22px] font-medium">{product.name}</h2>
        <div className="text-[17px]/6 font-semibold">{formatPrice(product.priceCents, i18n.language)}</div>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_44px] gap-2">
        <button
          type="button"
          aria-pressed={picked}
          aria-disabled={blocked || undefined}
          onClick={() => {
            if (!blocked) onToggle();
          }}
          className={`h-11 truncate rounded-xl border px-1 text-base font-semibold ${
            picked ? 'border-primary bg-primary text-on-primary' : 'border-border bg-control text-text'
          }`}
        >
          {picked ? t('picked') : blocked ? t('max', { max: MAX_PICKS }) : t('pick')}
          <span className="sr-only"> {product.name}</span>
        </button>
        <ShopLink product={product} />
      </div>
    </article>
  );
}
