import i18n from 'i18next';
import { totalCents } from '../domain/picks';
import type { Product } from '../domain/types';
import { formatPrice } from '../i18n/format';

/** Where Trempel lives: the draft gives its own address. */
export const appUrl = (): string => new URL(import.meta.env.BASE_URL, location.href).href;

/** What "Copy links" copies: each item with its shop link, the total and the address of the app. */
export function outfitText(title: string, products: Product[], { locale, appUrl }: { locale: string; appUrl: string }): string {
  const price = (cents: number) => formatPrice(cents, locale);
  const items = products.map((p) => {
    const line = `${p.shopName} · ${p.name} · ${price(p.priceCents)}`;
    // Only web addresses, as on the shop button.
    return p.shopUrl && /^https?:\/\//i.test(p.shopUrl) ? `${line}\n${p.shopUrl}` : line;
  });
  return [title, ...items, `${i18n.t('share.total', { price: price(totalCents(products)) })}\n${appUrl}`].join('\n\n');
}
