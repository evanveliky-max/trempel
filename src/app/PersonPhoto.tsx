import { useState } from 'react';
import { Icon } from '../ui/Icon';
import { isFigure } from './figure';
import { usePhotoUrl } from './usePhotoUrl';

/** A photo of a person. A drawn person is the plain sign instead. The place around it needs a size, "relative" and "grid place-items-center". */
export function PersonPhoto({ photoId, alt }: { photoId: string; alt: string }) {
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
    <img
      src={url}
      alt={alt}
      onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
      className={`absolute inset-0 size-full max-w-none object-cover object-top ${ratio === null ? 'opacity-0' : ''}`}
    />
  );
}
