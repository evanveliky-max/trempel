import type { ReactNode } from 'react';

interface Props {
  pressed: boolean;
  onClick(): void;
  children: ReactNode;
  className?: string;
}

/** A choice that can be on or off. */
export function Chip({ pressed, onClick, children, className = 'h-11 text-[15px]' }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`flex min-w-0 items-center justify-center gap-[7px] rounded-full border font-medium ${
        pressed ? 'border-primary bg-primary text-on-primary' : 'border-border bg-control text-text'
      } ${className}`}
    >
      {children}
    </button>
  );
}
