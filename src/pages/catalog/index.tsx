import { useEffect, useEffectEvent, useId, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { PageHeader } from '../../app/PageHeader';
import { PersonMenu } from '../../app/PersonMenu';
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
import { ProductCard, ProductSkeleton } from './ProductCard';

const TYPING_PAUSE_MS = 250;
/** Made up on purpose (the owner asked, 31 Dec 2026): the stub has 41 products. Not from the API. */
const SHOWN_TOTAL = 2_345_123;

const GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(160px,calc(50%-6px)),1fr))] gap-x-3 gap-y-6';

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
    <Shell
      wide
      header={
        <PageHeader
          title={t('common:title.catalog')}
          right={
            <>
              <button
                ref={filtersButton}
                type="button"
                aria-label={active > 0 ? t('filtersOn', { count: active }) : t('filters')}
                onClick={() => setSheetOpen(true)}
                className={`pill-40 flex min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-full text-[15px] font-semibold ${active > 0 ? 'bg-primary px-3 text-on-primary' : 'bg-surface'}`}
              >
                <Icon name="filters" size={18} />
                {active > 0 && active}
              </button>
              <PersonMenu />
            </>
          }
        />
      }
    >
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          search(typed);
        }}
        className="flex h-11.5 shrink-0 items-center gap-2.5 rounded-full bg-surface px-4 has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-primary"
      >
        <Icon name="search" size={18} className="shrink-0 text-muted" />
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
          className="h-11 min-w-0 flex-1 text-base text-ellipsis outline-none"
        />
      </form>
      <p className="-mt-1 px-4 text-[13px] text-muted">{t('available', { count: SHOWN_TOTAL })}</p>
      {/* The line above is a made-up total. How many a search found is not shown, but a screen reader says it after every search. */}
      <div role={found ? 'status' : undefined} className="sr-only">
        {found && t('products', { count: found.total })}
      </div>
      <FilterTags
        filters={filters}
        onChange={(next) => {
          // The pressed tag goes away, and the focus must not go with it.
          filtersButton.current?.focus();
          setFilters(next);
        }}
      />
      {found === null ? (
        <LoadState
          state={products.state === 'error' ? 'error' : 'loading'}
          onRetry={products.retry}
          skeleton={
            <div className={GRID}>
              {Array.from({ length: 6 }, (_, i) => (
                <ProductSkeleton key={i} />
              ))}
            </div>
          }
        />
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
          className={`${GRID} aria-busy:opacity-60`}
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
