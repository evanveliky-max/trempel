import { useTranslation } from 'react-i18next';
import type { Product } from '../domain/types';
import { Icon } from './Icon';
import { showToast } from './Toast';

/** Opens the product in its shop. Without an address it says so. */
export function ShopLink({ product, className = '' }: { product: Product; className?: string }) {
  const { t } = useTranslation();
  const label = t('viewInShop', { name: product.name });
  const look = `box-border grid size-11 shrink-0 place-items-center rounded-xl border border-border ${className}`;
  const icon = <Icon name="external" size={20} />;
  // Only web addresses: the backend's text must not be able to run code.
  if (product.shopUrl && /^https?:\/\//i.test(product.shopUrl))
    return (
      <a href={product.shopUrl} target="_blank" rel="noopener noreferrer" aria-label={label} className={look}>
        {icon}
      </a>
    );
  return (
    <button type="button" aria-label={label} onClick={() => showToast(t('noShopLink'))} className={look}>
      {icon}
    </button>
  );
}
