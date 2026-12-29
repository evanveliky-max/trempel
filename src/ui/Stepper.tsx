import { useEffect, useId, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { MAX_TEMPERATURE, MIN_TEMPERATURE, stepTemperature } from '../domain/temperature';
import { formatTemperature } from '../i18n/format';
import { IconButton } from './IconButton';

const HOLD_MS = 400;
const REPEAT_MS = 80;

interface Props {
  label: string;
  value: number | null;
  onChange(value: number | null): void;
}

/** Temperature counter: tap for one degree, hold to run. */
export function Stepper({ label, value, onChange }: Props) {
  const { t, i18n } = useTranslation();
  const labelId = useId();
  const latest = useRef({ value, onChange });
  useEffect(() => {
    latest.current = { value, onChange };
  });

  const step = (delta: 1 | -1) => {
    const next = stepTemperature(latest.current.value, delta);
    if (next === latest.current.value) return;
    latest.current.value = next; // a quick next step must not wait for the render
    latest.current.onChange(next);
  };

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The click that ends a hold must not add one more degree. */
  const held = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  const hold = (delta: 1 | -1) => {
    held.current = false;
    const run = () => {
      held.current = true;
      step(delta);
      timer.current = setTimeout(run, REPEAT_MS);
    };
    stop();
    timer.current = setTimeout(run, HOLD_MS);
  };

  const button = (delta: 1 | -1) => (
    <IconButton
      icon={delta === 1 ? 'plus' : 'minus'}
      label={t(delta === 1 ? 'increase' : 'decrease', { label })}
      iconSize={18}
      className="touch-manipulation rounded-full select-none"
      onPointerDown={() => hold(delta)}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={() => {
        if (!held.current) step(delta);
        held.current = false;
      }}
    />
  );

  return (
    <div className="flex h-11.5 items-center rounded-full bg-surface pr-1 pl-4.5 text-base">
      <span id={labelId} className="min-w-0 flex-1 truncate font-medium">
        {label}
      </span>
      {value !== null && <IconButton icon="close" iconSize={16} label={t('clear', { label })} className="text-muted" onClick={() => onChange(null)} />}
      {button(-1)}
      <div
        role="spinbutton"
        tabIndex={0}
        aria-labelledby={labelId}
        aria-valuemin={MIN_TEMPERATURE}
        aria-valuemax={MAX_TEMPERATURE}
        aria-valuenow={value ?? undefined}
        aria-valuetext={value === null ? t('notSet') : formatTemperature(value, i18n.language)}
        onKeyDown={(e) => {
          if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
          e.preventDefault();
          step(e.key === 'ArrowUp' ? 1 : -1);
        }}
        className={`min-w-9 text-center ${value === null ? 'text-muted' : ''}`}
      >
        {value === null ? t('notSet') : formatTemperature(value, i18n.language)}
      </div>
      {button(1)}
    </div>
  );
}
