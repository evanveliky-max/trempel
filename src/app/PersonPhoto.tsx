import { useState } from 'react';
import { Icon } from '../ui/Icon';
import { OpenPicture } from '../ui/OpenPicture';
import { isFigure } from './figure';
import { usePhotoUrl } from './usePhotoUrl';

/** A photo of a person. A drawn person is the plain sign instead. The place around it needs a size, "relative" and "grid place-items-center". With "open", a tap opens the photo, its title is the alt. */
export function PersonPhoto({ photoId, alt, open = false }: { photoId: string; alt: string; open?: boolean }) {
  const url = usePhotoUrl(photoId);
  const [ratio, setRatio] = useState<number | null>(null);
  if (!url) return null;
  if (ratio !== null && isFigure(ratio))
    return (
      <span role={alt ? 'img' : undefined} aria-label={alt || undefined}>
        <Icon name="person" size={40} stroke={1.6} />
      </span>
    );
  return (
    <>
      <img
        src={url}
        alt={alt}
        onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
        className={`absolute inset-0 size-full max-w-none object-cover object-top ${ratio === null ? 'opacity-0' : ''}`}
      />
      {open && ratio !== null && <OpenPicture src={url} title={alt} />}
    </>
  );
}
