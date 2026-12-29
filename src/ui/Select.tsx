import { useId } from 'react';
import { Field, FIELD } from './Field';

interface Props<T extends string> {
  label: string;
  hint?: string;
  value: T;
  options: { value: T; label: string }[];
  onChange(value: T): void;
}

export function Select<T extends string>({ label, hint, value, options, onChange }: Props<T>) {
  const id = useId();
  return (
    <Field id={id} label={label} hint={hint}>
      <select
        id={id}
        className={FIELD}
        value={value}
        aria-describedby={hint && `${id}-hint`}
        onChange={(e) => onChange(e.target.value as T)}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}
