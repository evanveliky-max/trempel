import { create } from 'zustand';
import { EMPTY_FILTERS } from '../../domain/filters';
import { audienceOf } from '../../domain/people';
import type { Audience, Filters } from '../../domain/types';
import { useApp } from '../../state/store';

interface CatalogState {
  /** What is in the search field. */
  typed: string;
  /** What is searched for: follows `typed` after a pause. */
  text: string;
  filters: Omit<Filters, 'audience'>;
  /** Chosen by hand. Counts only for the person it was chosen with: another person brings their own. */
  audience: { chosenWith: string; value: Audience | null } | null;
}

const START: CatalogState = { typed: '', text: '', filters: EMPTY_FILTERS, audience: null };

/** Kept while the app is open, so that a visit to another page does not lose the search. */
const useCatalogState = create<CatalogState>()(() => START);

export const resetCatalog = () => useCatalogState.setState(START, true);

export function useCatalog() {
  const { typed, text, filters, audience } = useCatalogState();
  const person = useApp((s) => s.people.find((p) => p.id === s.activePersonId) ?? s.people[0]!);
  const preset = audienceOf(person.style);
  const chosenWith = `${person.id} ${preset}`;
  const set = useCatalogState.setState;
  const setFilters = (f: Filters) => set({ filters: f, audience: { chosenWith, value: f.audience } });
  return {
    typed,
    text,
    filters: { ...filters, audience: audience?.chosenWith === chosenWith ? audience.value : preset } satisfies Filters,
    setTyped: (value: string) => set({ typed: value }),
    search: (value: string) => set({ text: value.trim() }),
    setFilters,
    clear: () => {
      set({ typed: '', text: '' });
      setFilters(EMPTY_FILTERS);
    },
  };
}
