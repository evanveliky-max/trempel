import { useId, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { useApi } from '../../api/client';
import { useLoad } from '../../app/useLoad';
import { activeFilters, EMPTY_FILTERS } from '../../domain/filters';
import { AUDIENCES, CATEGORIES, COLORS, SEASONS, type Color, type Filters } from '../../domain/types';
import { Button } from '../../ui/Button';
import { Chip } from '../../ui/Chip';
import { Select } from '../../ui/Select';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';

const SWATCHES: Record<Color, string> = {
  black: '#1c1c1f',
  white: '#fbf6ee',
  grey: '#9a9aa2',
  beige: '#d8c3a0',
  brown: '#6b4a35',
  navy: '#24327a',
  blue: '#6f93cf',
  green: '#3f6b52',
  red: '#c0392b',
  pink: '#e8a0b4',
};

const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const toText = (cents: number | null) => (cents === null ? '' : String(cents / 100));
const toCents = (text: string) => {
  const digits = text.replace(/\D/g, '').slice(0, 6);
  return digits === '' ? null : Number(digits) * 100;
};

interface Props {
  /** The search text also counts: the button says how many products are left with both. */
  text: string;
  filters: Filters;
  onApply(filters: Filters): void;
  onClose(): void;
}

/** Changes a copy of the filters. Closing without the button drops it. */
export function FiltersSheet({ text, filters, onApply, onClose }: Props) {
  const { t, i18n } = useTranslation('catalog');
  const api = useApi();
  const [draft, setDraft] = useState(filters);
  const change = (part: Partial<Filters>) => setDraft({ ...draft, ...part });

  const locale = i18n.language;
  const found = useLoad(JSON.stringify([locale, text, draft]), (signal) => api.searchProducts({ locale, text, filters: draft }, signal));
  // While counting, the last number stays: the button must not blink.
  const total = (found.state === 'loading' ? found.previous : found.data)?.total;
  const everything = text === '' && activeFilters(draft).length === 0;
  const label = everything ? t('showAll') : total === undefined ? t('showSome') : total === 0 ? t('noneFit') : t('show', { count: total });
  const blocked = total === 0 && !everything;

  return (
    <Sheet open onClose={onClose} title={t('filters')}>
      <div className="grid grid-cols-2 gap-3">
        <Select
          label={t('categoryLabel')}
          value={draft.category ?? ''}
          options={[{ value: '', label: t('any') }, ...CATEGORIES.map((value) => ({ value, label: t(`category.${value}`) }))]}
          onChange={(value) => change({ category: value || null })}
        />
        <Select
          label={t('audienceLabel')}
          value={draft.audience ?? ''}
          options={[{ value: '', label: t('any') }, ...AUDIENCES.map((value) => ({ value, label: t(`audience.${value}`) }))]}
          onChange={(value) => change({ audience: value || null })}
        />
      </div>
      <Choices label={t('colorLabel')}>
        {COLORS.map((c) => (
          <Chip key={c} pressed={draft.colors.includes(c)} onClick={() => change({ colors: toggle(draft.colors, c) })}>
            <span className="box-border size-[15px] shrink-0 rounded-full border border-[#85858f]" style={{ background: SWATCHES[c] }} />
            <span className="truncate">{t(`color.${c}`)}</span>
          </Chip>
        ))}
      </Choices>
      <Choices label={t('seasonLabel')}>
        {SEASONS.map((s) => (
          <Chip key={s} pressed={draft.seasons.includes(s)} onClick={() => change({ seasons: toggle(draft.seasons, s) })}>
            <span className="truncate">{t(`season.${s}`)}</span>
          </Chip>
        ))}
      </Choices>
      <div className="grid grid-cols-2 gap-3">
        {(['minCents', 'maxCents'] as const).map((key) => (
          <TextField
            key={key}
            label={t(key === 'minCents' ? 'minPrice' : 'maxPrice')}
            prefix="€"
            inputMode="numeric"
            autoComplete="off"
            placeholder={t('any')}
            value={toText(draft[key])}
            onChange={(value) => change({ [key]: toCents(value) })}
          />
        ))}
      </div>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <Button className="px-5" onClick={() => setDraft(EMPTY_FILTERS)}>
          {t('reset')}
        </Button>
        <Button
          look="primary"
          aria-disabled={blocked || undefined}
          className={blocked ? 'bg-[#333338]! text-[#c9c9cf]!' : ''}
          onClick={() => {
            if (!blocked) onApply(draft);
          }}
        >
          {label}
        </Button>
      </div>
    </Sheet>
  );
}

function Choices({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-2">
      <div id={id} className="text-base/[22px] font-medium">
        {label}
      </div>
      {/* Four in a row, fewer on a narrow phone. */}
      <div role="group" aria-labelledby={id} className="grid grid-cols-[repeat(auto-fill,minmax(max(80px,22%),1fr))] gap-2">
        {children}
      </div>
    </div>
  );
}
