import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { IconButton } from './IconButton';

interface Props {
  open: boolean;
  onClose(): void;
  title: string;
  children: ReactNode;
}

/** Panel that slides up from the bottom. The browser's own dialog keeps the focus inside and gives it back. */
export function Sheet(props: Props) {
  return props.open ? <OpenSheet {...props} /> : null;
}

function OpenSheet({ onClose, title, children }: Props) {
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
      className="fixed inset-0 m-0 flex h-full max-h-none w-full max-w-none flex-col justify-end border-0 bg-black/60 p-0 text-text backdrop:bg-transparent"
    >
      <div className="mx-auto box-border flex max-h-[90dvh] w-full max-w-[600px] animate-rise flex-col gap-[18px] overflow-y-auto rounded-t-3xl bg-sheet px-4 pt-2 pb-[calc(20px+env(safe-area-inset-bottom))]">
        <div className="-mb-2 flex h-13 shrink-0 items-center gap-3">
          <h2 id={titleId} className="min-w-0 flex-1 text-[21px]/[27px] font-semibold">
            {title}
          </h2>
          <IconButton icon="close" label={t('close')} onClick={onClose} className="-mr-2" />
        </div>
        {children}
      </div>
    </dialog>
  );
}
