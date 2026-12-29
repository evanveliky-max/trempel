import type { ReactNode } from 'react';

export const FIELD = 'h-13 w-full box-border rounded-[14px] border border-border bg-surface px-3.5 text-[17px] text-text';

/** Label above a control, optional hint below. */
export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base/[22px] font-medium">
        {label}
      </label>
      {children}
      {hint && (
        <div id={`${id}-hint`} className="text-[15px]/[21px] text-muted">
          {hint}
        </div>
      )}
    </div>
  );
}
