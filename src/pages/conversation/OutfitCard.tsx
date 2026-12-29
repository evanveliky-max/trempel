import { useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import { formatPrice } from '../../i18n/format';
import type { OutfitMessage } from '../../state/thread';
import { useStylist } from '../../state/useStylist';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { Button, LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { ProductThumb } from '../../ui/ProductThumb';
import { ShopLink } from '../../ui/ShopLink';
import { showToast } from '../../ui/Toast';

interface Props {
  message: OutfitMessage;
  /** The catalog shows the latest outfit of the chat only. */
  latest: boolean;
}

export function OutfitCard({ message: { id, outfit }, latest }: Props) {
  const { t, i18n } = useTranslation(['chat', 'common']);
  const { swap } = useStylist();
  const tryOnOutfit = useTryOnOutfit();
  const [swapping, setSwapping] = useState(false);
  const titleId = useId();
  const price = (cents: number) => formatPrice(cents, i18n.language);

  const swapItem = async (productId: string) => {
    if (swapping) return;
    setSwapping(true);
    try {
      if (!(await swap(id, productId))) showToast(t('noOther'));
    } catch (e) {
      console.warn('No options', e);
      showToast(t('common:loadError'));
    } finally {
      setSwapping(false);
    }
  };

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={titleId}
      className="flex scroll-mt-3 flex-col gap-3.5 rounded-[4px_20px_20px_20px] border border-line bg-sheet p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 id={titleId} className="min-w-0 text-[21px]/[26px] font-semibold tracking-[-0.01em]">
          {outfit.title}
        </h2>
        <div aria-live="polite" className="shrink-0 text-[28px]/[30px] font-semibold tracking-[-0.02em]">
          {price(totalCents(outfit.products))}
        </div>
      </div>
      {outfit.note && <p className="text-base/[23px] text-[#d4d4d8]">{outfit.note}</p>}
      <ul aria-busy={swapping}>
        {/* The place is the key: after a swap the focus stays on the same button. */}
        {outfit.products.map((p, place) => (
          <li key={place} className="grid grid-cols-[64px_minmax(0,1fr)_auto] items-center gap-3 border-t border-line py-2">
            <div className="grid h-18 place-items-center rounded-xl bg-photo">
              <ProductThumb product={p} size={{ w: 52, h: 67 }} />
            </div>
            <div>
              <div className="text-base/[21px] font-medium">{p.name}</div>
              <div className="text-[15px]/[21px] text-muted">{p.shopName}</div>
              <div className="text-base/[21px]">{price(p.priceCents)}</div>
            </div>
            <div className="flex gap-2">
              <IconButton
                icon="swap"
                iconSize={20}
                label={t('swap', { name: p.name })}
                onClick={() => void swapItem(p.id)}
                className="rounded-xl border border-border bg-control"
              />
              <ShopLink product={p} className="bg-control" />
            </div>
          </li>
        ))}
      </ul>
      <Button look="primary" onClick={() => tryOnOutfit(outfit.products.map((p) => p.id))}>
        <Icon name="wand" size={20} />
        {t('common:tryOn')}
      </Button>
      {latest && <LinkButton to="/catalog/outfit">{t('openInCatalog')}</LinkButton>}
    </section>
  );
}
