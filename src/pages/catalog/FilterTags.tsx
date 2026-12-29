import { useTranslation } from 'react-i18next';
import { activeFilters, type ActiveFilter } from '../../domain/filters';
import type { Filters } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { Icon } from '../../ui/Icon';

/** The applied filters, each with a cross. */
export function FilterTags({ filters, onChange }: { filters: Filters; onChange(filters: Filters): void }) {
  const { t, i18n } = useTranslation('catalog');
  const nameOf = (f: ActiveFilter): string => {
    switch (f.key) {
      case 'category':
        return t(`category.${f.value}`);
      case 'audience':
        return t(`audience.${f.value}`);
      case 'colors':
        return t(`color.${f.value}`);
      case 'seasons':
        return t(`season.${f.value}`);
      case 'minCents':
        return t('from', { price: formatPrice(f.value, i18n.language) });
      case 'maxCents':
        return t('upTo', { price: formatPrice(f.value, i18n.language) });
    }
  };
  const active = activeFilters(filters);
  if (active.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {active.map((f) => {
        const name = nameOf(f);
        return (
          <button
            key={`${f.key} ${f.value}`}
            type="button"
            aria-label={t('removeFilter', { name })}
            onClick={() => onChange(f.without)}
            className="flex h-11 items-center gap-2 rounded-full border border-border bg-control pr-3 pl-4 text-base font-medium"
          >
            {name}
            <Icon name="close" size={18} />
          </button>
        );
      })}
    </div>
  );
}
