import type { ReactNode } from 'react';
import { Toaster } from './Toast';
import { useModal } from './useModal';

interface Props {
  role?: 'alertdialog';
  labelledBy: string;
  describedBy?: string;
  onClose(): void;
  /** Colour around the panel. */
  shade: string;
  /** Size and spacing of the panel. */
  className: string;
  children: ReactNode;
}

/** The browser's own dialog at the bottom of the screen: it keeps the focus inside and gives it back. */
export function BottomDialog({ role, labelledBy, describedBy, onClose, shade, className, children }: Props) {
  const ref = useModal();
  return (
    <dialog
      ref={ref}
      role={role}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none flex-col justify-end border-0 p-0 text-text backdrop:bg-transparent ${shade}`}
    >
      <div
        className={`mx-auto box-border flex w-full animate-rise flex-col overflow-y-auto rounded-t-[26px] bg-surface px-5 pb-[calc(20px+env(safe-area-inset-bottom))] ${className}`}
      >
        {children}
      </div>
      <Toaster />
    </dialog>
  );
}
