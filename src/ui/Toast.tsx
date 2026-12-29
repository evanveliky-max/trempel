import { useEffect, useId } from 'react';
import { create } from 'zustand';

interface Toast {
  text: string;
  action?: { label: string; run: () => void };
}

const SHOW_MS = 6000;
/** hosts: places that can show a message. An open sheet covers the page, so it has its own; the last one shows it. */
const useToast = create<{ toast: Toast | null; hosts: string[] }>()(() => ({ toast: null, hosts: [] }));
const hide = () => useToast.setState({ toast: null });

export const showToast = (text: string, action?: Toast['action']): void => useToast.setState({ toast: { text, action } });

/** Sits at the top: the bottom belongs to the navigation and the buttons. */
export function Toaster() {
  const id = useId();
  const toast = useToast((s) => (s.hosts.at(-1) === id ? s.toast : null));
  useEffect(() => {
    useToast.setState((s) => ({ hosts: [...s.hosts, id] }));
    return () => useToast.setState((s) => ({ hosts: s.hosts.filter((h) => h !== id) }));
  }, [id]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(hide, SHOW_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 top-[calc(68px+env(safe-area-inset-top))] z-30 flex justify-center">
      {toast && (
        <div className="pointer-events-auto flex min-h-12 max-w-full items-center gap-1 rounded-3xl bg-text pl-5 text-base/[22px] text-surface shadow-[0_12px_32px_rgba(0,0,0,.25)]">
          <span className="min-w-0 py-2 pr-5">{toast.text}</span>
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
