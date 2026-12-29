import { useId, type ComponentProps } from 'react';
import { Field, FIELD } from './Field';

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'prefix'> {
  label: string;
  value: string;
  onChange(value: string): void;
}

/** Label above, a currency sign inside. */
export function TextField({ label, prefix, value, onChange, ...rest }: Props & { prefix: string }) {
  const id = useId();
  return (
    <Field id={id} label={label}>
      <div className={`${FIELD} flex items-center gap-2 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary`}>
        <span aria-hidden="true">{prefix}</span>
        <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className="h-11 min-w-0 flex-1 outline-none" {...rest} />
      </div>
    </Field>
  );
}

/** Label and text in one row. error: what is wrong with the text. */
export function RowField({ label, error, value, onChange, ...rest }: Props & { error?: string }) {
  const id = useId();
  return (
    <div>
      <label className="flex h-11.5 items-center gap-3 rounded-full bg-surface px-4.5 text-base focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-primary">
        <span className="max-w-1/2 truncate font-medium">{label}</span>
        <input
          value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={!!error}
          aria-describedby={error && id}
          className="h-11 min-w-0 flex-1 text-right text-ellipsis text-muted outline-none"
          {...rest}
        />
      </label>
      {error && (
        <div id={id} className="px-4.5 pt-1.5 text-[15px]/[21px] text-danger">
          {error}
        </div>
      )}
    </div>
  );
}
