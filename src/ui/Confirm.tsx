import { useId } from 'react';
import { BottomDialog } from './BottomDialog';
import { Button } from './Button';

interface Props {
  title: string;
  text: string;
  keepLabel: string;
  confirmLabel: string;
  onKeep(): void;
  onConfirm(): void;
}

/** Asks before something is deleted. The safe answer comes first and has the focus. */
export function Confirm({ title, text, keepLabel, confirmLabel, onKeep, onConfirm }: Props) {
  const id = useId();
  return (
    <BottomDialog
      role="alertdialog"
      labelledBy={`${id}-title`}
      describedBy={`${id}-text`}
      onClose={onKeep}
      shade="bg-black/60"
      className="max-h-[90dvh] max-w-[600px] gap-[18px] pt-[22px]"
    >
      <div className="flex flex-col gap-1.5">
        <h2 id={`${id}-title`} className="text-[19px]/6 font-semibold wrap-anywhere">
          {title}
        </h2>
        <p id={`${id}-text`} className="text-base/[23px] text-[#d4d4d8]">
          {text}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">
        <Button onClick={onKeep}>{keepLabel}</Button>
        <Button look="danger" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </BottomDialog>
  );
}
