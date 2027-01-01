import { useEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../domain/picks';
import type { Outfit } from '../domain/types';
import { formatPrice } from '../i18n/format';
import { OpenPicture } from './OpenPicture';
import { ProductThumb } from './ProductThumb';
import { Sheet } from './Sheet';
import { ShopLink } from './ShopLink';

interface Props {
  outfit: Outfit;
  /** The product whose price tag was tapped. */
  highlightId: string | null;
  onClose(): void;
  /** Below the list, for example the buttons that share it. */
  footer?: ReactNode;
}

export function OutfitItemsSheet({ outfit, highlightId, onClose, footer }: Props) {
  const { t, i18n } = useTranslation();
  const price = (cents: number) => formatPrice(cents, i18n.language);
  const marked = useRef<HTMLLIElement>(null);
  // On a low screen the list scrolls.
  useEffect(() => {
    // In braces: new browsers return a promise here, and React would take it for a cleanup function.
    marked.current?.scrollIntoView?.({ block: 'nearest' });
  }, []);

  return (
    <Sheet
      open
      compact
      onClose={onClose}
      title={t('inThisOutfit')}
      aside={<span className="text-lg font-semibold">{price(totalCents(outfit.products))}</span>}
    >
      <ul>
        {outfit.products.map((p) => {
          const highlighted = p.id === highlightId;
          return (
            <li
              key={p.id}
              ref={highlighted ? marked : undefined}
              aria-current={highlighted || undefined}
              className={`-mx-2 grid grid-cols-[54px_minmax(0,1fr)_auto_44px] items-center gap-3 rounded-[18px] px-2 py-[7px] ${
                highlighted ? 'bg-bg' : ''
              }`}
            >
              <div className="relative grid h-13.5 place-items-center rounded-[14px] bg-photo">
                <ProductThumb product={p} size={{ w: 44, h: 44 }} />
                <OpenPicture src={p.image.url} title={p.name} />
              </div>
              <div>
                <div className="text-[15px]/5 font-medium">{p.name}</div>
                <div className="text-[15px]/5 text-muted">{p.shopName}</div>
              </div>
              <div className="text-base font-semibold">{price(p.priceCents)}</div>
              <ShopLink product={p} />
            </li>
          );
        })}
      </ul>
      {footer && <div className="mt-3">{footer}</div>}
    </Sheet>
  );
}
