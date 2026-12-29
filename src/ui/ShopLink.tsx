import { useTranslation } from 'react-i18next';
import type { Product } from '../domain/types';
import { Icon } from './Icon';
import { showToast } from './Toast';

/** Opens the product in its shop. Without an address it says so. wide: the button of a card, with a word on it. */
export function ShopLink({ product, wide = false }: { product: Product; wide?: boolean }) {
  const { t } = useTranslation();
  const label = t('viewInShop', { name: product.name });
  const look = wide
    ? 'pill-36 flex min-w-0 items-center justify-center gap-1.5 rounded-2xl px-1 text-sm font-medium inset-ring inset-ring-line'
    : 'pill-40 grid w-11 shrink-0 place-items-center rounded-full bg-control';
  const inside = (
    <>
      <Icon name="external" size={wide ? 14 : 18} className="shrink-0" />
      {wide && <span className="truncate">{t('view')}</span>}
    </>
  );
  // Only web addresses: the backend's text must not be able to run code.
  if (product.shopUrl && /^https?:\/\//i.test(product.shopUrl))
    return (
      <a href={product.shopUrl} target="_blank" rel="noopener noreferrer" aria-label={label} className={look}>
        {inside}
      </a>
    );
  return (
    <button type="button" aria-label={label} onClick={() => showToast(t('noShopLink'))} className={look}>
      {inside}
    </button>
  );
}
