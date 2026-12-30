import { useTranslation } from 'react-i18next';
import type { Product } from '../domain/types';
import { formatPrice } from '../i18n/format';
import { inOneColumn, maxWidthOf } from './flatLay';

interface Props {
  products: Product[];
  onPick(productId: string): void;
  /** Where it lies: the distances to the edges. */
  className: string;
}

/** The clothes of an outfit laid out, each with its price. */
export function FlatLay({ products, onPick, className }: Props) {
  const { t, i18n } = useTranslation();
  return (
    <ul className={`absolute grid auto-rows-[minmax(0,1fr)] grid-cols-2 gap-x-2 gap-y-3.5 ${className}`}>
      {products.map((p, i) => {
        const alone = inOneColumn(i, products.length);
        const price = formatPrice(p.priceCents, i18n.language);
        return (
          <li key={p.id} className={`min-h-0 min-w-0 ${alone ? 'col-span-2' : ''}`}>
            <button
              type="button"
              aria-label={t('showItem', { name: p.name, price })}
              onClick={() => onPick(p.id)}
              className="flex size-full flex-col items-center justify-center gap-2 rounded-2xl"
            >
              <img src={p.image.url} alt="" className="h-[calc(100%-26px)] min-h-0 object-contain" style={{ maxWidth: maxWidthOf(p, alone) }} />
              <span className="shrink-0 text-sm/[18px] font-medium">{price}</span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
