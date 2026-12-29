import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../api/client';
import type { Product } from '../domain/types';
import { useLoad } from './useLoad';

/** The products with these ids, in this order. Asks the backend only for those that are neither known nor asked for yet. */
export function useProducts(ids: string[], known: Product[] = []): { state: 'loading' | 'error' | 'ready'; data: Product[] | null; retry(): void } {
  const api = useApi();
  const locale = useTranslation().i18n.language;
  const isKnown = (id: string) => known.some((p) => p.id === id);
  const [asked, setAsked] = useState(ids);
  const added = ids.filter((id) => !asked.includes(id) && !isKnown(id));
  if (added.length > 0) setAsked([...asked, ...added]);
  const { state, data, retry } = useLoad(`${locale} ${asked.join()}`, (signal) =>
    asked.length > 0 ? api.getByIds({ locale, productIds: asked, outfitIds: [] }, signal).then((r) => r.products) : Promise.resolve([]),
  );
  return { state, data: data && ids.flatMap((id) => [...data, ...known].find((p) => p.id === id) ?? []), retry };
}
