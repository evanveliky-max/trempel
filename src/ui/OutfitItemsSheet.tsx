import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../domain/picks';
import type { Outfit } from '../domain/types';
import { formatPrice } from '../i18n/format';
import { Button } from './Button';
import { Icon } from './Icon';
import { ProductThumb } from './ProductThumb';
import { Sheet } from './Sheet';
import { ShopLink } from './ShopLink';

interface Props {
  outfit: Outfit;
  /** The product whose price tag was tapped. */
  highlightId: string | null;
  onClose(): void;
  onTryOn?(): void;
}

export function OutfitItemsSheet({ outfit, highlightId, onClose, onTryOn }: Props) {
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
      aside={<span className="text-[22px] font-semibold">{price(totalCents(outfit.products))}</span>}
    >
      <ul>
        {outfit.products.map((p) => {
          const highlighted = p.id === highlightId;
          return (
            <li
              key={p.id}
              ref={highlighted ? marked : undefined}
              aria-current={highlighted || undefined}
              className={`-mx-2 grid grid-cols-[64px_minmax(0,1fr)_auto_44px] items-center gap-3.5 rounded-[14px] border-t border-line px-2 py-[9px] ${
                highlighted ? 'bg-[#34343b]' : ''
              }`}
            >
              <div className="grid h-18 place-items-center rounded-xl bg-photo">
                <ProductThumb product={p} size={{ w: 46, h: 60 }} />
              </div>
              <div>
                <div className="text-[17px]/[22px] font-medium">{p.name}</div>
                <div className="text-[15px]/[21px] text-muted">{p.shopName}</div>
              </div>
              <div className="text-lg font-semibold">{price(p.priceCents)}</div>
              <ShopLink product={p} className="bg-control" />
            </li>
          );
        })}
      </ul>
      {onTryOn && (
        <Button look="primary" onClick={onTryOn} className="mt-3">
          <Icon name="wand" size={20} />
          {t('tryOn')}
        </Button>
      )}
    </Sheet>
  );
}
