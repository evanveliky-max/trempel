import type { ComponentProps } from 'react';
import { Link } from 'react-router';

type Look = 'primary' | 'secondary' | 'danger' | 'warning';

const BASE = 'box-border flex h-11.5 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-center text-base/5 font-semibold';
const LOOKS: Record<Look, string> = {
  primary: 'bg-primary text-on-primary disabled:bg-control disabled:text-muted',
  // A sheet is as white as this button.
  secondary: 'bg-surface text-text in-[dialog]:bg-control disabled:opacity-50',
  danger: 'bg-danger text-on-primary',
  warning: 'text-danger',
};
const classes = (look: Look, extra = '') => `${BASE} ${LOOKS[look]} ${extra}`;

export function Button({ look = 'secondary', className, ...rest }: ComponentProps<'button'> & { look?: Look }) {
  return <button type="button" className={classes(look, className)} {...rest} />;
}

export function LinkButton({ look = 'secondary', className, ...rest }: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link className={classes(look, className)} {...rest} />;
}
