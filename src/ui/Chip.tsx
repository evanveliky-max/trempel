import type { ReactNode } from 'react';

interface Props {
  pressed: boolean;
  onClick(): void;
  children: ReactNode;
  className?: string;
}

/** A choice that can be on or off. */
export function Chip({ pressed, onClick, children, className = 'px-4' }: Props) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={`pill-40 flex min-w-0 items-center justify-center gap-[7px] rounded-full text-[15px] font-medium ${
        pressed ? 'bg-primary text-on-primary' : 'bg-surface text-text in-[dialog]:bg-control'
      } ${className}`}
    >
      {children}
    </button>
  );
}
