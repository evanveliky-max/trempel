import { useState } from 'react';
import type { Person } from '../domain/types';
import { isFigure } from './figure';
import { Icon } from '../ui/Icon';
import { OpenPicture } from '../ui/OpenPicture';
import { Picture } from '../ui/Picture';
import { usePhotoUrl } from './usePhotoUrl';

/** Round face of a person. Decoration: the name stands next to it or in the label around it. With a title, a tap opens the photo. */
export function Avatar({ person, size, title }: { person: Pick<Person, 'photoId'>; size: number; title?: string }) {
  return <Face src={usePhotoUrl(person.photoId)} size={size} title={title} />;
}

export function Face({ src, size, title }: { src: string | Blob | null; size: number; title?: string }) {
  const [ratio, setRatio] = useState<number | null>(null);
  // The drawn people of a first visit have no face to show: they get the same sign as somebody without a photo.
  const unknown = !src || (ratio !== null && isFigure(ratio));
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden rounded-full ${unknown ? 'bg-raised text-text' : 'bg-photo'}`}
      style={{ width: size, height: size }}
    >
      {unknown ? (
        <Icon name="person" size={size * 0.55} stroke={1.9} />
      ) : (
        <Picture
          src={src}
          alt=""
          onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
          className={`absolute size-full object-cover object-top ${ratio === null ? 'opacity-0' : ''}`}
        />
      )}
      {!unknown && ratio !== null && title && typeof src === 'string' && <OpenPicture src={src} title={title} />}
    </span>
  );
}
