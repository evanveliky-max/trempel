import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Icon } from './Icon';
import { pictureFile, sharePicture } from './sharePicture';
import { useModal } from './useModal';
import { ZoomArea } from './ZoomArea';
import { toggle, WHOLE } from './zoom';

interface Props {
  src: string;
  title: string;
  onClose(): void;
}

const round = 'grid size-13 shrink-0 place-items-center rounded-full bg-surface';

/** A picture over the whole screen: back and the title at the top, share and zoom at the bottom. */
export function ImageViewer({ src, title, onClose }: Props) {
  const { t } = useTranslation();
  const heading = useId();
  const ref = useModal(true);
  const [view, setView] = useState(WHOLE);
  const [file, setFile] = useState<File | null>(null);
  useEffect(() => {
    let live = true;
    // Without the file there is nothing to share: the button stays off.
    pictureFile(src).then(
      (made) => live && setFile(made),
      () => {},
    );
    return () => void (live = false);
  }, [src]);
  const zoomed = view.scale > 1;

  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      onCancel={(e) => {
        e.preventDefault();
        // React passes it on to a sheet below, which would close too.
        e.stopPropagation();
        onClose();
      }}
      className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-clip border-0 bg-bg p-0 text-start text-text outline-none backdrop:bg-bg"
    >
      <div className="mx-auto box-border flex h-full max-w-[600px] flex-col pt-[env(safe-area-inset-top)] pb-[calc(16px+env(safe-area-inset-bottom))]">
        {/* As high as Back, which looks 40 px: the same room above and below it, then the picture. */}
        <header className="grid h-14.5 shrink-0 grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2.5 px-4">
          <button type="button" aria-label={t('back')} onClick={onClose} className="pill-40 grid w-11 place-items-center rounded-full bg-surface">
            <Icon name="back" size={19} />
          </button>
          <h2 id={heading} className="truncate text-center text-[19px]/6 font-semibold">
            {title}
          </h2>
        </header>
        <ZoomArea src={src} view={view} onView={setView} />
        <div className="flex shrink-0 justify-between px-4 pt-3">
          <button type="button" aria-label={t('picture.share')} disabled={!file} onClick={() => file && void sharePicture(file)} className={`${round} disabled:text-muted`}>
            <Icon name="upload" size={22} />
          </button>
          <button type="button" aria-label={t(zoomed ? 'picture.whole' : 'picture.zoomIn')} onClick={() => setView(toggle(view))} className={round}>
            <Icon name={zoomed ? 'zoomOut' : 'zoomIn'} size={22} />
          </button>
        </div>
      </div>
    </dialog>
  );
}
