import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Product } from '../domain/types';
import { sharePhoto } from '../share/sharePhoto';
import { appUrl, outfitText } from '../share/text';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { showToast } from '../ui/Toast';

interface Props {
  /** The first line of the copied text. */
  title: string;
  products: Product[];
  /** undefined: there is no photo to share. null: it is not there yet. */
  photoUrl: string | null | undefined;
}

/** "Share photo" and "Copy links": the photo goes to the share menu, the links to the clipboard. */
export function ShareButtons({ title, products, photoUrl }: Props) {
  const { t, i18n } = useTranslation();
  const photo = usePhotoFile(photoUrl ?? null);

  const copy = () =>
    // In the tap itself: some browsers allow the clipboard only there.
    navigator.clipboard
      .writeText(outfitText(title, products, { locale: i18n.language, appUrl: appUrl() }))
      .then(
        () => showToast(t('share.copied')),
        () => showToast(t('share.copyFailed')),
      );

  return (
    <div className={`grid gap-2.5 ${photoUrl === undefined ? '' : 'grid-cols-2'}`}>
      {photoUrl !== undefined && (
        <Button disabled={!photo} onClick={() => void sharePhoto(photo!)} className="min-w-0">
          <Icon name="share" size={20} className="shrink-0" />
          <span className="truncate">{t('share.photo')}</span>
        </Button>
      )}
      <Button onClick={() => void copy()} className="min-w-0">
        <Icon name="copy" size={20} className="shrink-0" />
        <span className="truncate">{t('share.copy')}</span>
      </Button>
    </div>
  );
}

/** The photo as a file, made before the tap: on an iPhone the share menu opens only right after it. */
function usePhotoFile(url: string | null): File | null {
  const [file, setFile] = useState<{ url: string; file: File } | null>(null);
  useEffect(() => {
    if (!url) return;
    let wanted = true;
    fetch(url)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`${r.status}`))))
      .then((blob) => {
        const ending = blob.type === 'image/png' ? 'png' : 'jpg';
        if (wanted) setFile({ url, file: new File([blob], `trempel-outfit.${ending}`, { type: blob.type || 'image/jpeg' }) });
      })
      .catch((e: unknown) => console.warn('The photo to share could not be read', e));
    return () => {
      wanted = false;
    };
  }, [url]);
  return file?.url === url ? file.file : null;
}
