import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useOptions } from '../../app/useOptions';
import { MAX_PICKS, totalCents } from '../../domain/picks';
import type { Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { useApp } from '../../state/store';
import { withProduct, type OutfitMessage } from '../../state/thread';
import { Button, LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { IconButton } from '../../ui/IconButton';
import { showToast } from '../../ui/Toast';
import { ProductCard } from '../catalog/ProductCard';

/** The last outfit of the chat, one product per card, with options for one of its items. */
export function CatalogOutfitPage() {
  const message = useApp((s) => s.thread?.messages.findLast((m): m is OutfitMessage => m.kind === 'outfit'));
  return message ? <OutfitInCatalog key={message.id} message={message} /> : null;
}

function OutfitInCatalog({ message: { id: messageId, outfit } }: { message: OutfitMessage }) {
  const { t, i18n } = useTranslation(['catalog', 'common']);
  const { picks, togglePick, replacePicks, undoPicks, swapPick, setThread } = useApp();
  const { products } = outfit;
  const count = products.length;
  const picked = products.filter((p) => picks.includes(p.id)).length;

  const pickAll = () => {
    if (replacePicks(products.map((p) => p.id))) showToast(t('common:picksReplaced'), { label: t('common:undo'), run: undoPicks });
  };

  return (
    <Shell
      wide
      header={<PageHeader title={t('common:title.catalog')} back="/chat/current" />}
      bar={
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[17px] font-medium">{t('pickedCount', { count: picked, max: count })}</span>
          {picked < count ? (
            <Button look="primary" onClick={pickAll}>
              {t('pickAll', { count })}
            </Button>
          ) : (
            <LinkButton look="primary" to="/try-on">
              <Icon name="wand" size={20} />
              {t('common:tryOn')}
            </LinkButton>
          )}
        </div>
      }
    >
      <Link
        to="/catalog"
        className="box-content flex h-11 items-center gap-2 self-start rounded-full bg-surface pr-3.5 pl-4 text-[15px] font-medium"
      >
        <Icon name="sparkles" size={18} />
        {t('fromChat')}
        <span className="sr-only">. {t('closeOutfit')}</span>
        <Icon name="close" size={16} />
      </Link>
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-lg/6 font-semibold">{outfit.title}</h2>
        <div data-testid="total" className="shrink-0 text-lg/6 font-semibold">
          {formatPrice(totalCents(products), i18n.language)}
        </div>
      </div>
      <Options
        id={messageId}
        products={products}
        onChange={(old, next) => {
          setThread(withProduct(useApp.getState().thread!, messageId, old.id, next));
          swapPick(old.id, next.id);
        }}
      />
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(160px,calc(50%-6px)),1fr))] gap-x-3 gap-y-6">
        {products.map((p, place) => (
          <ProductCard key={place} product={p} picked={picks.includes(p.id)} full={picks.length >= MAX_PICKS} onToggle={() => togglePick(p.id)} />
        ))}
      </div>
    </Shell>
  );
}

interface OptionsProps {
  id: string;
  products: Product[];
  onChange(old: Product, next: Product): void;
}

/** Goes through what the trousers can be changed for. An outfit without them uses its first item that has options. */
function Options({ id, products, onChange }: OptionsProps) {
  const { t } = useTranslation(['catalog', 'common']);
  const found = useOptions(id, products);

  if (found.state === 'error')
    return (
      <Button onClick={found.retry} className="self-center">
        {t('common:tryAgain')}
      </Button>
    );
  if (found.state === 'ready' && !found.data) return null;
  const { place, options } = found.data ?? { place: 0, options: [] };
  const now = products[place]!;
  const n = options.findIndex((p) => p.id === now.id);
  const go = (step: number) => () => {
    if (options.length > 0) onChange(now, options[(n + step + options.length) % options.length]!);
  };
  const look = 'pill-40 rounded-full bg-surface';
  return (
    <div aria-busy={found.state === 'loading'} className="flex items-center justify-between gap-3">
      <IconButton icon="chevronLeft" iconSize={19} label={t('previousOption')} onClick={go(-1)} className={look} />
      <span role="status" className="text-center text-base font-medium">
        {options.length > 0 && t('option', { n: n + 1, count: options.length })}
      </span>
      <IconButton icon="chevronRight" iconSize={19} label={t('nextOption')} onClick={go(1)} className={look} />
    </div>
  );
}
