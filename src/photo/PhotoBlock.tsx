import { useTranslation } from 'react-i18next';
import { usePhotoUrl } from '../app/usePhotoUrl';
import { putPhoto } from '../storage/db';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { usePhotoFile } from './usePhotoFile';

interface Props {
  photoId: string | null;
  title: string;
  /** Gets the id of the new photo. Who keeps it also deletes the old one. */
  onChange(photoId: string): void;
}

export function PhotoBlock({ photoId, title, onChange }: Props) {
  const { t } = useTranslation('tryOn');
  const url = usePhotoUrl(photoId);
  const { field, choose } = usePhotoFile((photo) => void putPhoto(photo).then(onChange));
  return (
    <section className="grid grid-cols-[minmax(90px,132px)_minmax(min-content,1fr)] items-center gap-4">
      <div
        className={`box-border grid h-[190px] place-items-center overflow-hidden rounded-2xl text-muted ${
          photoId ? 'bg-photo' : 'border-[1.5px] border-dashed border-[#63636c] bg-surface'
        }`}
      >
        {url ? <img src={url} alt={title} className="h-44 max-w-full object-contain" /> : !photoId && <Icon name="person" size={44} stroke={1.6} />}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <h2 className="text-[19px]/6 font-semibold wrap-anywhere">{title}</h2>
        <p className="text-base/[22px] text-[#d4d4d8]">{t('photoUse')}</p>
        {field}
        <Button onClick={choose} className="mt-1">
          <Icon name="upload" size={20} />
          {t(photoId ? 'change' : 'upload')}
        </Button>
      </div>
    </section>
  );
}
