import type { ReactNode } from 'react';

export const FIELD = 'h-11.5 w-full box-border rounded-[14px] border border-line bg-surface px-3.5 text-base text-text in-[dialog]:bg-bg';

/** Label above a control. */
export function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label htmlFor={id} className="text-[15px]/5 font-medium">
        {label}
      </label>
      {children}
    </div>
  );
}
