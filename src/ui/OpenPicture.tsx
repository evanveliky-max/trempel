import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ImageViewer } from './ImageViewer';

interface Props {
  src: string;
  title: string;
}

/**
 * An invisible button over a picture that opens it over the whole screen. The element around needs "relative".
 * It lies over the picture instead of around it, so that the picture stays a picture for screen readers and tests.
 * Buttons that come after it in the same element lie over it and keep their taps.
 */
export function OpenPicture({ src, title }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={t('picture.open', { name: title })}
        onClick={() => setOpen(true)}
        className="absolute inset-0 rounded-[inherit]"
      />
      {open && <ImageViewer src={src} title={title} onClose={() => setOpen(false)} />}
    </>
  );
}
