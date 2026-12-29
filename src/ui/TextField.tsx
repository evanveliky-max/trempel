import { useId, type ComponentProps } from 'react';
import { Field, FIELD } from './Field';

interface Props extends Omit<ComponentProps<'input'>, 'value' | 'onChange' | 'prefix'> {
  label: string;
  /** For example a currency sign. */
  prefix?: string;
  /** What is wrong with the text. */
  error?: string;
  value: string;
  onChange(value: string): void;
}

export function TextField({ label, prefix, error, value, onChange, ...rest }: Props) {
  const id = useId();
  const input = (className: string) => (
    <input id={id} value={value} onChange={(e) => onChange(e.target.value)} className={className} aria-invalid={!!error} aria-describedby={error && `${id}-hint`} {...rest} />
  );
  return (
    <Field id={id} label={label} error={error}>
      {prefix ? (
        <div className={`${FIELD} flex items-center gap-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-white`}>
          <span aria-hidden="true">{prefix}</span>
          {input('h-12 min-w-0 flex-1 outline-none')}
        </div>
      ) : (
        input(FIELD)
      )}
    </Field>
  );
}
