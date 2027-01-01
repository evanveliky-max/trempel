import { useTranslation } from 'react-i18next';
import { Avatar } from '../../app/Avatar';
import { displayName } from '../../app/displayName';
import { YOU_ID } from '../../domain/people';
import type { Person } from '../../domain/types';
import { PhotoButton } from '../../photo/PhotoButton';
import { usePersonPhoto } from '../../photo/usePersonPhoto';

interface Props {
  person: Person;
  /** A photo for one time, instead of the person's own. */
  otherPhotoId: string | null;
  readingOther: boolean;
  onPhoto(photoId: string): void;
  onOther(): void;
  /** Back to the person's own photo. */
  onBack(): void;
}

/** The place where the try-on will be. Until then it shows whose photo is used, and can change it. */
export function PersonStage({ person, otherPhotoId, readingOther, onPhoto, onOther, onBack }: Props) {
  const { t } = useTranslation('tryOn');
  const { t: common } = useTranslation();
  const { field, choose, reading } = usePersonPhoto(onPhoto);
  const isYou = person.id === YOU_ID;
  const name = displayName(person, common);
  const photoId = otherPhotoId ?? person.photoId;
  const hint = otherPhotoId ? t('otherPhotoUse') : photoId ? t('here') : isYou ? t('addYourPhoto') : t('addPhotoOf', { name });
  return (
    <section aria-label={t('photo')} className="flex min-h-59 flex-1 flex-col items-center justify-center rounded-[28px] bg-surface px-5 pt-5 pb-3 text-center">
      <Avatar key={photoId} person={{ photoId }} size={104} title={otherPhotoId ? t('photo') : isYou ? t('yourPhoto') : t('photoOf', { name })} />
      <p className="max-w-65 pt-3.5 pb-3 text-[17px]/[23px] font-medium wrap-anywhere">{hint}</p>
      {field}
      <PhotoButton hasPhoto={!!photoId} reading={otherPhotoId ? readingOther : reading} onClick={otherPhotoId ? onOther : choose} />
      <button type="button" onClick={otherPhotoId ? onBack : onOther} className="h-11 max-w-full truncate rounded-full px-4 text-[15px] font-medium text-muted">
        {!otherPhotoId ? t('otherPhoto') : isYou ? t('backToYours') : t('backTo', { name })}
      </button>
    </section>
  );
}
