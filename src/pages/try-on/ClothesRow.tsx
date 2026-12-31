import { useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { Icon } from '../../ui/Icon';
import { LoadingImage } from '../../ui/LoadingImage';
import { OpenPicture } from '../../ui/OpenPicture';

/** The picked clothes in one row that scrolls sideways. */
export function ClothesRow({ products, onRemove }: { products: Product[]; onRemove(id: string): void }) {
  const { t, i18n } = useTranslation('tryOn');
  const price = (cents: number) => formatPrice(cents, i18n.language);
  const title = useRef<HTMLHeadingElement>(null);
  return (
    <section className="flex shrink-0 flex-col gap-2.5">
      <div className="flex items-baseline justify-between gap-3 text-lg/6 font-semibold">
        <h2 ref={title} tabIndex={-1} className="outline-none">
          {products.length > 0 ? t('pieces', { count: products.length }) : t('noClothes')}
        </h2>
        <span data-testid="total">{price(totalCents(products))}</span>
      </div>
      {products.length > 0 && (
        <ul className="-mx-4 flex gap-2.5 overflow-x-auto overscroll-x-contain px-4 [scrollbar-width:none]">
          {products.map((p) => (
            <li key={p.id} className="relative w-28 shrink-0">
              <div className="relative grid h-28 place-items-center rounded-[20px] bg-surface">
                <LoadingImage hanger={40} src={p.image.url} alt={p.name} className="size-24 object-contain" />
                <OpenPicture src={p.image.url} title={p.name} />
              </div>
              <div className="pt-1.5 text-center text-[15px]/5 text-muted">{price(p.priceCents)}</div>
              <button
                type="button"
                aria-label={t('remove', { name: p.name })}
                onClick={() => {
                  // This button goes away, so the focus needs another place.
                  title.current?.focus({ preventScroll: true });
                  onRemove(p.id);
                }}
                className="absolute top-0 right-0 grid size-11 place-items-center rounded-full"
              >
                <span className="grid size-7.5 place-items-center rounded-full bg-control">
                  <Icon name="close" size={14} stroke={2.2} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
