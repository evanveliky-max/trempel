import { useEffect, useEffectEvent, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '../ui/Button';
import { Icon, type IconName } from '../ui/Icon';
import { useModal } from '../ui/useModal';
import { CropArea } from './CropArea';
import { flipCrop, FULL, isFull, turnCrop, type Crop } from './crop';
import { copy, cut, mirror, turn } from './edit';
import { loadImage } from './image';

interface Props {
  /** An upright photo from processPhoto. */
  photo: Blob;
  onCancel(): void;
  /** Gets the photo as it is in the frame, or the same one when nothing was changed. */
  onDone(photo: Blob): void;
  /** Making the new picture failed. */
  onFail(): void;
}

/** Over the whole screen, right after a photo is chosen: crop, turn, mirror. */
export function PhotoEditor({ photo, onCancel, onDone, onFail }: Props) {
  const { t } = useTranslation('tryOn');
  const title = useId();
  const ref = useModal(true);
  const [original, setOriginal] = useState<HTMLCanvasElement | null>(null);
  const [picture, setPicture] = useState<HTMLCanvasElement | null>(null);
  const [crop, setCrop] = useState<Crop>(FULL);
  const [busy, setBusy] = useState(false);

  const keep = useEffectEvent(() => onDone(photo));
  useEffect(() => {
    let live = true;
    loadImage(photo).then(
      (image) => {
        if (!live) return;
        const canvas = copy(image);
        setOriginal(canvas);
        setPicture(canvas);
      },
      // processPhoto has just opened it, so this is not expected. The photo is good as it is.
      () => live && keep(),
    );
    return () => void (live = false);
  }, [photo]);

  const change = (next: HTMLCanvasElement, nextCrop: Crop) => {
    setPicture(next);
    setCrop(nextCrop);
  };
  const done = async () => {
    if (!picture) return;
    if (picture === original && isFull(crop)) return onDone(photo); // nothing changed, nothing is lost
    setBusy(true);
    try {
      onDone(await cut(picture, crop));
    } catch {
      onFail();
    }
  };

  const tools: [IconName, string, () => void][] = [
    ['rotate', t('rotate'), () => picture && change(turn(picture), turnCrop(crop))],
    ['flip', t('flip'), () => picture && change(mirror(picture), flipCrop(crop))],
    ['reset', t('reset'), () => original && change(original, FULL)],
  ];

  return (
    <dialog
      ref={ref}
      aria-labelledby={title}
      onCancel={(e) => {
        e.preventDefault();
        onCancel();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-clip border-0 bg-bg p-0 text-start text-text outline-none backdrop:bg-bg"
    >
      <div className="mx-auto box-border flex h-full max-w-[600px] flex-col gap-3 px-4 pt-[env(safe-area-inset-top)] pb-[calc(16px+env(safe-area-inset-bottom))]">
        <header className="grid h-14 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-2">
          <button type="button" onClick={onCancel} className="h-11 justify-self-start truncate px-1 text-[17px] text-muted">
            {t('cancel')}
          </button>
          <h2 id={title} className="truncate text-[17px] font-semibold">
            {t('editPhoto')}
          </h2>
        </header>
        {picture ? <CropArea picture={picture} crop={crop} onCrop={setCrop} label={t('photo')} /> : <div className="flex-1 rounded-[28px] bg-photo" />}
        <div className="flex shrink-0 justify-center gap-7">
          {tools.map(([icon, label, act]) => (
            <button key={icon} type="button" disabled={!picture || busy} onClick={act} className="flex min-w-16 flex-col items-center gap-1.5 text-[13px] text-muted">
              <span className="grid size-12 place-items-center rounded-full bg-control text-text">
                <Icon name={icon} size={22} stroke={1.8} />
              </span>
              {label}
            </button>
          ))}
        </div>
        <Button look="primary" disabled={!picture || busy} onClick={() => void done()}>
          {t('usePhoto')}
        </Button>
      </div>
    </dialog>
  );
}
