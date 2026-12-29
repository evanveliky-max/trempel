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
      className="h-full! w-14! touch-manipulation rounded-[13px] select-none"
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
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-base/[22px] font-medium">
        {label}
      </span>
      <div className="flex h-13 items-stretch rounded-[14px] border border-border bg-surface">
        {button(-1)}
        <div className="relative flex min-w-0 flex-1 items-center justify-center border-x border-border">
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
            className="px-2 text-[17px]"
          >
            {value === null ? <span className="text-muted">{t('notSet')}</span> : formatTemperature(value, i18n.language)}
          </div>
          {value !== null && (
            <IconButton
              icon="close"
              iconSize={18}
              label={t('clear', { label })}
              className="absolute right-0 h-full! text-muted"
              onClick={() => onChange(null)}
            />
          )}
        </div>
        {button(1)}
      </div>
    </div>
  );
}
