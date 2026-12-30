import { useTranslation } from 'react-i18next';
import type { Product } from '../domain/types';
import { Icon } from './Icon';
import { showToast } from './Toast';

/** Opens the product in its shop. Without an address it says so. square: next to the button of a card. */
export function ShopLink({ product, square = false }: { product: Product; square?: boolean }) {
  const { t } = useTranslation();
  const label = t('viewInShop', { name: product.name });
  const look = `grid w-11 shrink-0 place-items-center ${square ? 'h-11 rounded-[14px] border border-line bg-surface' : 'pill-40 rounded-full bg-control'}`;
  const inside = <Icon name="external" size={18} />;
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
