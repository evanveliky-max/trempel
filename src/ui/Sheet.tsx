import { useId, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomDialog } from './BottomDialog';
import { IconButton } from './IconButton';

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

/** Panel that slides up from the bottom. */
export function Sheet(props: Props) {
  return props.open ? <OpenSheet {...props} /> : null;
}

function OpenSheet({ onClose, title, aside, compact = false, children }: Props) {
  const { t } = useTranslation();
  const titleId = useId();

  return (
    <BottomDialog
      labelledBy={titleId}
      onClose={onClose}
      shade="bg-black/40"
      className={`${compact ? 'max-h-[70dvh] max-w-[520px]' : 'max-h-[90dvh] max-w-[600px] gap-[18px]'}`}
    >
      {/* The space above is inside: outside, what scrolls would show through it. */}
      <div className={`sticky top-0 z-10 box-border flex shrink-0 items-center gap-3 bg-surface pt-2 ${compact ? 'h-16' : '-mb-2 h-15'}`}>
        <h2 id={titleId} className="min-w-0 flex-1 text-lg/6 font-semibold">
          {title}
        </h2>
        {aside}
        <IconButton icon="close" label={t('close')} onClick={onClose} className="-mr-3 rounded-full" />
      </div>
      {children}
    </BottomDialog>
  );
}
