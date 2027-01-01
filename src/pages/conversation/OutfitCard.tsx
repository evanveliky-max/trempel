import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { totalCents } from '../../domain/picks';
import { formatPrice } from '../../i18n/format';
import { useApp } from '../../state/store';
import { withNextOutfit, type OutfitMessage } from '../../state/thread';
import { useTryOnOutfit } from '../../state/useTryOnOutfit';
import { Button, LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { OpenPicture } from '../../ui/OpenPicture';
import { ProductThumb } from '../../ui/ProductThumb';
import { ShopLink } from '../../ui/ShopLink';

interface Props {
  message: OutfitMessage;
  /** The catalog shows the latest outfit of the chat only. */
  latest: boolean;
}

/** The outfits of one answer, one at a time. The one on the screen is the one that everything else is about. */
export function OutfitCard({ message: { id, outfit, variants }, latest }: Props) {
  const { t, i18n } = useTranslation(['chat', 'common']);
  const tryOnOutfit = useTryOnOutfit();
  const titleId = useId();
  const several = variants.length > 1;
  const go = (step: 1 | -1) => () => {
    const { thread, setThread } = useApp.getState();
    if (thread) setThread(withNextOutfit(thread, id, step));
  };
  const arrow = 'pill-40 rounded-full bg-control';
  const price = (cents: number) => formatPrice(cents, i18n.language);

  return (
    <section aria-labelledby={titleId} className="flex flex-col gap-2 rounded-[22px] bg-surface p-3">
      {/* On top and always of one height: the lists differ in length, and the arrows must stay under the finger. */}
      <div className="flex items-center gap-1 pl-1">
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="truncate text-base/6 font-semibold">
            {outfit.title}
          </h2>
          <div className="flex gap-2 text-sm/5">
            <span className="font-semibold">{price(totalCents(outfit.products))}</span>
            {several && (
              <span role="status" className="text-muted">
                {t('outfitOf', { n: variants.findIndex((o) => o.id === outfit.id) + 1, count: variants.length })}
              </span>
            )}
          </div>
        </div>
        {several && (
          <>
            <IconButton icon="chevronLeft" iconSize={19} label={t('previousOutfit')} onClick={go(-1)} className={arrow} />
            <IconButton icon="chevronRight" iconSize={19} label={t('nextOutfit')} onClick={go(1)} className={arrow} />
          </>
        )}
      </div>
      <ul className="flex flex-col gap-1.5">
        {outfit.products.map((p) => (
          <li key={p.id} className="grid grid-cols-[44px_minmax(0,1fr)_auto_44px] items-center gap-2.5">
            <div className="relative grid h-12 place-items-center rounded-xl bg-photo">
              <ProductThumb product={p} size={{ w: 36, h: 40 }} />
              <OpenPicture src={p.image.url} title={p.name} />
            </div>
            <div>
              <div className="truncate text-[15px]/5 font-medium">{p.name}</div>
              <div className="truncate text-[13px]/[17px] text-muted">{p.shopName}</div>
            </div>
            <div className="text-[15px]/5 font-semibold">{price(p.priceCents)}</div>
            <ShopLink product={p} />
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2 *:flex-1">
        <Button look="primary" onClick={() => tryOnOutfit(outfit.products.map((p) => p.id))}>
          <Icon name="wand" size={18} />
          {t('common:tryOn')}
        </Button>
        {latest && (
          <LinkButton to="/catalog/outfit" className="bg-control! whitespace-nowrap">
            {t('openInCatalog')}
          </LinkButton>
        )}
      </div>
    </section>
  );
}
