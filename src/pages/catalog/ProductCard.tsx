import { useTranslation } from 'react-i18next';
import { MAX_PICKS } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { isPhoto } from '../../ui/flatLay';
import { LoadingImage } from '../../ui/LoadingImage';
import { OpenPicture } from '../../ui/OpenPicture';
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
    <article aria-label={product.name} className="flex min-w-0 flex-col gap-2.5">
      <div className="relative aspect-[175/224] rounded-[18px] bg-photo">
        <LoadingImage
          hanger={56}
          src={product.image.url}
          alt=""
          loading="lazy"
          className={`absolute inset-0 box-border size-full ${isPhoto(product) ? 'rounded-[18px] object-cover' : 'object-contain p-3'}`}
        />
        <OpenPicture src={product.image.url} title={product.name} />
      </div>
      <div className="flex-1">
        <div className="text-[15px]/5 text-muted">{product.shopName}</div>
        <h2 className="truncate text-[17px]/[22px] font-medium">{product.name}</h2>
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
          className={`h-11 truncate rounded-[14px] border px-1 text-base font-semibold ${
            picked ? 'border-primary bg-primary text-on-primary' : `border-line bg-surface ${blocked ? 'text-muted' : ''}`
          }`}
        >
          {picked ? t('picked') : blocked ? t('max', { max: MAX_PICKS }) : t('pick')}
          <span className="sr-only"> {product.name}</span>
        </button>
        <ShopLink square product={product} />
      </div>
    </article>
  );
}

/** The empty shape of a card, of the same size: nothing jumps when the clothes are there. */
export function ProductSkeleton() {
  return (
    <div className="flex min-w-0 flex-col gap-2.5">
      <div className="aspect-[175/224] skeleton rounded-[18px]" />
      <div className="flex h-16.5 flex-col justify-around py-0.5">
        <div className="h-3 w-2/5 skeleton rounded-full" />
        <div className="h-3.5 w-4/5 skeleton rounded-full" />
        <div className="h-3.5 w-1/4 skeleton rounded-full" />
      </div>
      <div className="h-11 skeleton rounded-[14px]" />
    </div>
  );
}
