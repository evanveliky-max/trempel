import { useTranslation } from 'react-i18next';
import { useApi } from '../api/client';
import type { Product } from '../domain/types';
import { useLoad, type Loaded } from './useLoad';

/** What one item can be changed for. The item itself is among the options. */
export interface Options {
  /** Place of the item in the outfit. */
  place: number;
  options: Product[];
}

/**
 * Options for the trousers, or without them for the first item that has any. null: nothing can be changed.
 * Asked once per outfitId and not after every change: the order of the options must stay.
 */
export function useOptions(outfitId: string, products: Product[] | null): Loaded<Options | null> {
  const api = useApi();
  const locale = useTranslation().i18n.language;
  return useLoad(`${locale} ${products ? outfitId : ''}`, async (signal) => {
    if (!products) return null;
    const inOrder = [...products.filter((p) => p.category === 'bottoms'), ...products.filter((p) => p.category !== 'bottoms')];
    for (const p of inOrder) {
      const keepIds = products.flatMap((x) => (x === p ? [] : x.id));
      const options = await api.getAlternatives({ locale, productId: p.id, keepIds }, signal);
      if (options.length > 1) return { place: products.indexOf(p), options };
    }
    return null;
  });
}
