import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PersonPhoto } from '../app/PersonPhoto';
import { usePhotoUrl } from '../app/usePhotoUrl';
import { savePhoto } from '../storage/db';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { showToast } from '../ui/Toast';
import { usePhotoFile } from './usePhotoFile';

interface Props {
  photoId: string | null;
  title: string;
  /** The picture for a screen reader, if the title does not say it. */
  alt?: string;
  /** The size of the profile. The try-on shows the photo larger. */
  small?: boolean;
  /** Only with `small`, see PersonPhoto. */
  figureHeight?: number;
  /** Gets the id of the new photo. Who keeps it also deletes the old one. */
  onChange(photoId: string): void;
  /** Whether a chosen photo is still being read. */
  onReading?(reading: boolean): void;
}

export function PhotoBlock({ photoId, title, alt = title, small = false, figureHeight = 150, onChange, onReading }: Props) {
  const { t } = useTranslation(['tryOn', 'common']);
  const url = usePhotoUrl(photoId);
  const { field, choose, reading } = usePhotoFile(async (photo) => {
    try {
      onChange(await savePhoto(photo));
    } catch {
      showToast(t('common:photoNotSaved')); // the old photo is still there
    }
  });
  useEffect(() => onReading?.(reading), [reading, onReading]);
  return (
    <section className={`grid items-center gap-4 ${small ? 'grid-cols-[minmax(90px,116px)_minmax(min-content,1fr)]' : 'grid-cols-[minmax(90px,132px)_minmax(min-content,1fr)]'}`}>
      <div
        className={`relative box-border grid place-items-center ${small ? 'h-41' : 'h-[190px]'} overflow-hidden rounded-2xl text-muted ${
          photoId ? 'bg-photo' : 'border-[1.5px] border-dashed border-[#63636c] bg-surface'
        }`}
      >
        {small && photoId && <PersonPhoto key={photoId} photoId={photoId} alt={alt} figureHeight={figureHeight} />}
        {!small && url && <img src={url} alt={alt} className="h-44 max-w-full object-contain" />}
        {!photoId && <Icon name="person" size={small ? 40 : 44} stroke={1.6} />}
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <h2 className="text-[19px]/6 font-semibold wrap-anywhere">{title}</h2>
        <p className="text-base/[22px] text-[#d4d4d8]">{t('photoUse')}</p>
        {field}
        <Button onClick={choose} className={small ? 'h-12!' : 'mt-1'}>
          <Icon name={reading ? 'spinner' : 'upload'} size={20} className={reading ? 'motion-safe:animate-spin' : undefined} />
          {reading ? t('common:readingPhoto') : t(photoId ? 'change' : 'upload')}
        </Button>
      </div>
    </section>
  );
}
