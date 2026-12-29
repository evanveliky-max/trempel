import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useLoad } from '../../app/useLoad';
import { activeFilters } from '../../domain/filters';
import { MAX_PICKS } from '../../domain/picks';
import { useApp } from '../../state/store';
import { Button } from '../../ui/Button';
import { Icon } from '../../ui/Icon';
import { LoadState } from '../../ui/LoadState';
import { useCatalog } from './catalogState';
import { FiltersSheet } from './FiltersSheet';
import { FilterTags } from './FilterTags';
import { PicksBar } from './PicksBar';
import { ProductCard } from './ProductCard';

const TYPING_PAUSE_MS = 250;

export function CatalogPage() {
  const { t, i18n } = useTranslation(['catalog', 'common']);
  const api = useApi();
  const { picks, togglePick } = useApp();
  const { typed, text, filters, setTyped, search, setFilters, clear } = useCatalog();
  const [sheetOpen, setSheetOpen] = useState(false);
  const searchId = useId();
  const filtersButton = useRef<HTMLButtonElement>(null);

  const searchTyped = useEffectEvent(() => search(typed));
  useEffect(() => {
    const timer = setTimeout(() => searchTyped(), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [typed]);

  const locale = i18n.language;
  const products = useLoad(JSON.stringify([locale, text, filters]), (signal) => api.searchProducts({ locale, text, filters }, signal));
  // The old products stay until the new ones are here: the page does not jump.
  const found = products.state === 'loading' ? products.previous : products.data;
  const active = activeFilters(filters).length;

  return (
    <Shell wide header={<PageHeader title={t('common:title.catalog')} />} bar={picks.length > 0 && <PicksBar count={picks.length} />}>
      <div className="flex items-center justify-between gap-3">
        <div role={found ? 'status' : undefined} className="text-base/[22px] text-muted">
          {found && t('products', { count: found.total })}
        </div>
        <button
          ref={filtersButton}
          type="button"
          onClick={() => setSheetOpen(true)}
          className="flex h-11 items-center gap-2 rounded-[14px] border border-border bg-control px-3.5 text-base font-medium"
        >
          <Icon name="filters" size={20} />
          {t('filters')}
          {active > 0 && (
            <span className="box-border h-6 min-w-6 rounded-xl bg-primary px-[7px] text-center text-sm/6 font-semibold text-on-primary">{active}</span>
          )}
        </button>
      </div>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(typed);
        }}
        className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-1.5 pl-4 has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-white"
      >
        <label htmlFor={searchId} className="sr-only">
          {t('search')}
        </label>
        <input
          id={searchId}
          type="search"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={t('search')}
          enterKeyHint="search"
          autoComplete="off"
          className="h-11 min-w-0 flex-1 text-[17px] text-ellipsis outline-none"
        />
        <button type="submit" aria-label={t('searchButton')} className="grid size-11 shrink-0 place-items-center rounded-[11px] bg-[#3e3e46] text-white">
          <Icon name="search" size={20} />
        </button>
      </form>
      <FilterTags
        filters={filters}
        onChange={(next) => {
          // The pressed tag goes away, and the focus must not go with it.
          filtersButton.current?.focus();
          setFilters(next);
        }}
      />
      {found === null ? (
        <LoadState state={products.state === 'error' ? 'error' : 'loading'} onRetry={products.retry} />
      ) : found.items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 p-10 text-center text-[17px]/6">
          {t('none')}
          <Button
            onClick={() => {
              filtersButton.current?.focus();
              clear();
            }}
          >
            {t('clear')}
          </Button>
        </div>
      ) : (
        <div
          aria-busy={products.state === 'loading'}
          className="grid grid-cols-[repeat(auto-fill,minmax(min(160px,100%),1fr))] gap-x-3 gap-y-6 aria-busy:opacity-60"
        >
          {found.items.map((p) => (
            <ProductCard key={p.id} product={p} picked={picks.includes(p.id)} full={picks.length >= MAX_PICKS} onToggle={() => togglePick(p.id)} />
          ))}
        </div>
      )}
      {sheetOpen && (
        <FiltersSheet
          text={text}
          filters={filters}
          onClose={() => setSheetOpen(false)}
          onApply={(next) => {
            setFilters(next);
            setSheetOpen(false);
          }}
        />
      )}
    </Shell>
  );
}
