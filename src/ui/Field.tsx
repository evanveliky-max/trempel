import type { ReactNode } from 'react';

export const FIELD = 'h-13 w-full box-border rounded-[14px] border border-border bg-surface px-3.5 text-[17px] text-text';

/** Label above a control, optional hint or error below. */
export function Field({ id, label, hint, error, children }: { id: string; label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-base/[22px] font-medium">
        {label}
      </label>
      {children}
      {(error ?? hint) && (
        <div id={`${id}-hint`} className={`text-[15px]/[21px] ${error ? 'text-[#ff9b9b]' : 'text-muted'}`}>
          {error ?? hint}
        </div>
      )}
    </div>
  );
}
