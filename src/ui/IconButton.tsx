import type { ComponentProps } from 'react';
import { Icon, type IconName } from './Icon';

interface Props extends Omit<ComponentProps<'button'>, 'aria-label' | 'children'> {
  icon: IconName;
  label: string;
  iconSize?: number;
  filled?: boolean;
}

export function IconButton({ icon, label, iconSize = 24, filled, className = '', ...rest }: Props) {
  return (
    <button type="button" aria-label={label} className={`grid size-11 shrink-0 place-items-center ${className}`} {...rest}>
      <Icon name={icon} size={iconSize} filled={filled} />
    </button>
  );
}
