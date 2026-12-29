import type { ComponentProps } from 'react';
import { Link } from 'react-router';

type Look = 'primary' | 'secondary' | 'danger' | 'warning';

const BASE = 'flex h-13 shrink-0 items-center justify-center gap-2 rounded-[14px] box-border';
const LOOKS: Record<Look, string> = {
  primary: 'px-4 bg-primary text-on-primary text-[17px] font-semibold disabled:bg-[#333338] disabled:text-[#c9c9cf]',
  secondary: 'px-3.5 border border-border bg-control text-text text-base font-medium disabled:opacity-50',
  danger: 'px-3.5 bg-danger text-white text-base font-semibold',
  warning: 'px-3.5 border border-[#ff8080] text-[#ff9b9b] text-base font-medium',
};
const classes = (look: Look, extra = '') => `${BASE} ${LOOKS[look]} ${extra}`;

export function Button({ look = 'secondary', className, ...rest }: ComponentProps<'button'> & { look?: Look }) {
  return <button type="button" className={classes(look, className)} {...rest} />;
}

export function LinkButton({ look = 'secondary', className, ...rest }: ComponentProps<typeof Link> & { look?: Look }) {
  return <Link className={classes(look, className)} {...rest} />;
}
