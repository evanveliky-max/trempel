import { useEffect } from 'react';
import { create } from 'zustand';

interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const SHOW_MS = 6000;
const useToast = create<{ toast: Toast | null }>()(() => ({ toast: null }));
const hide = () => useToast.setState({ toast: null });

export const showToast = (text: string, action?: Toast['action']): void => useToast.setState({ toast: { text, action } });

/** Sits at the top: the bottom belongs to the navigation and the buttons. */
export function Toaster() {
  const { toast } = useToast();
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-[calc(68px+env(safe-area-inset-top))] z-30 flex justify-center">
      {toast && (
        <div className="pointer-events-auto flex min-h-12 max-w-full items-center gap-1 rounded-[14px] border border-border bg-control pl-4 text-base/[22px] text-text shadow-[0_16px_40px_rgba(0,0,0,.5)]">
          <span className="min-w-0 py-2 pr-4">{toast.text}</span>
          {toast.action && (
            <button
              type="button"
              className="min-h-11 shrink-0 px-4 font-semibold"
              onClick={() => {
                toast.action!.run();
                hide();
              }}
            >
              {toast.action.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
