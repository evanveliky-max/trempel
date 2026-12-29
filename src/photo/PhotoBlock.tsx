import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { PersonPhoto } from '../app/PersonPhoto';
import { Icon } from '../ui/Icon';
import { PhotoButton } from './PhotoButton';
import { usePersonPhoto } from './usePersonPhoto';

interface Props {
  photoId: string | null;
  alt: string;
  /** See PersonPhoto. */
  figureHeight: number;
  /** Gets the id of the new photo. Who keeps it also deletes the old one. */
  onChange(photoId: string): void;
  /** Whether a chosen photo is still being read. */
  onReading?(reading: boolean): void;
}

/** The photo of a person on their page, and a button for another one. */
export function PhotoBlock({ photoId, alt, figureHeight, onChange, onReading }: Props) {
  const { t } = useTranslation('tryOn');
  const { field, choose, reading } = usePersonPhoto(onChange);
  useEffect(() => onReading?.(reading), [reading, onReading]);
  return (
    <section aria-label={t('photo')} className="flex items-center gap-4">
      <div className={`relative grid size-28 shrink-0 place-items-center overflow-hidden rounded-[26px] ${photoId ? 'bg-photo' : 'bg-surface text-muted'}`}>
        {photoId ? <PersonPhoto key={photoId} photoId={photoId} alt={alt} figureHeight={figureHeight} /> : <Icon name="person" size={40} stroke={1.6} />}
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-2.5">
        <p className="text-[15px]/[21px] text-muted wrap-anywhere">{t('photoUse')}</p>
        {field}
        <PhotoButton hasPhoto={!!photoId} reading={reading} onClick={choose} />
      </div>
    </section>
  );
}
