import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';
import { Toaster } from './Toast';

interface Props {
  open: boolean;
  onClose(): void;
  title: string;
  /** Next to the title, for example a total. */
  aside?: ReactNode;
  /** Lower and narrower, for a short list. */
  compact?: boolean;
  children: ReactNode;
}

/** Panel that slides up from the bottom. The browser's own dialog keeps the focus inside and gives it back. */
export function Sheet(props: Props) {
  return props.open ? <OpenSheet {...props} /> : null;
}

function OpenSheet({ onClose, title, aside, compact = false, children }: Props) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    // Closing before removal is what returns the focus to the button that opened the sheet.
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={`fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none flex-col justify-end border-0 p-0 text-text backdrop:bg-transparent ${
        compact ? 'bg-black/55' : 'bg-black/60'
      }`}
    >
      <div
        className={`mx-auto box-border flex w-full animate-rise flex-col overflow-y-auto rounded-t-3xl bg-sheet px-4 pt-2 pb-[calc(20px+env(safe-area-inset-bottom))] ${
          compact ? 'max-h-[70dvh] max-w-[520px]' : 'max-h-[90dvh] max-w-[600px] gap-[18px]'
        }`}
      >
        <div className={`sticky top-0 z-10 flex shrink-0 items-center gap-3 bg-sheet ${compact ? 'h-15' : '-mb-2 h-13'}`}>
          <h2 id={titleId} className={`min-w-0 flex-1 font-semibold ${compact ? 'text-xl/[26px]' : 'text-[21px]/[27px]'}`}>
            {title}
          </h2>
          {aside}
          <IconButton icon="close" label={t('close')} onClick={onClose} className="-mr-2" />
        </div>
        {children}
      </div>
      <Toaster />
    </dialog>
  );
}
