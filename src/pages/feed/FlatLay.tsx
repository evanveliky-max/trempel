import { useTranslation } from 'react-i18next';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { inOneColumn, isPhoto, maxWidthOf } from '../../ui/flatLay';
import { LoadingImage } from '../../ui/LoadingImage';

interface Props {
  products: Product[];
  onPick(productId: string): void;
}

/** The clothes of an outfit laid out, each with its price. */
export function FlatLay({ products, onPick }: Props) {
  const { t, i18n } = useTranslation('feed');
  return (
    <ul className="absolute inset-x-3 top-[calc(74px+env(safe-area-inset-top))] right-17 bottom-16.5 grid auto-rows-[minmax(0,1fr)] grid-cols-2 gap-x-2 gap-y-3.5">
      {products.map((p, i) => {
        const alone = inOneColumn(i, products.length);
        const price = formatPrice(p.priceCents, i18n.language);
        return (
          <li key={p.id} className={`min-h-0 min-w-0 ${alone ? 'col-span-2' : ''}`}>
            <button
              type="button"
              aria-label={t('showItem', { name: p.name, price })}
              onClick={() => onPick(p.id)}
              className="relative flex size-full flex-col items-center justify-center gap-2 rounded-2xl"
            >
              <LoadingImage hanger={48} src={p.image.url} alt="" className={`h-[calc(100%-26px)] min-h-0 ${isPhoto(p) ? 'w-full rounded-2xl object-cover' : 'object-contain'}`} style={{ maxWidth: maxWidthOf(p, alone) }} />
              <span className="shrink-0 text-sm/[18px] font-medium">{price}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
