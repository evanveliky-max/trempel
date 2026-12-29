import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_PICKS, totalCents } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { IconButton } from '../../ui/IconButton';
import { ProductThumb } from '../../ui/ProductThumb';
import { ShopLink } from '../../ui/ShopLink';

export function ClothesList({ products, onRemove }: { products: Product[]; onRemove(id: string): void }) {
  const { t, i18n } = useTranslation(['tryOn', 'common']);
  const price = (cents: number) => formatPrice(cents, i18n.language);
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 pb-2.5">
        <h2 ref={title} tabIndex={-1} className="text-[19px]/6 font-semibold outline-none">
          {t('clothes')}
        </h2>
        <span className="text-base/5 text-muted">{t('count', { count: products.length, max: MAX_PICKS })}</span>
      </div>
      <ul>
        {products.map((p) => (
          <li key={p.id} className="grid grid-cols-[60px_minmax(0,1fr)_auto] items-center gap-3 border-t border-line py-2">
            <div className="grid h-17 place-items-center rounded-xl bg-photo">
              <ProductThumb product={p} size={{ w: 46, h: 60 }} />
            </div>
            <div>
              <div className="text-[17px]/[22px] font-medium">{p.name}</div>
              <div className="text-[15px]/[21px] text-muted">{t('shopAndPrice', { shop: p.shopName, price: price(p.priceCents) })}</div>
            </div>
            <div className="flex gap-2">
              <ShopLink product={p} className="bg-control" />
              <IconButton
                icon="trash"
                iconSize={20}
                label={t('remove', { name: p.name })}
                onClick={() => {
                  // This button goes away, so the focus needs another place.
                  title.current?.focus({ preventScroll: true });
                  onRemove(p.id);
                }}
                className="box-border rounded-xl border border-border bg-control"
              />
            </div>
          </li>
        ))}
      </ul>
      <div className="flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="text-[17px] font-medium">{t('total')}</span>
        <span data-testid="total" className="text-[26px]/8 font-semibold tracking-[-0.02em]">
          {price(totalCents(products))}
        </span>
      </div>
    </section>
  );
}
