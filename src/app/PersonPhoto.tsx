import { useState } from 'react';
import { isFigure } from './figure';
import { usePhotoUrl } from './usePhotoUrl';

interface Props {
  photoId: string;
  alt: string;
  /** How high a drawn figure is: a lower one is seen whole, a higher one from the top. A real photo fills the place. */
  figureHeight: number;
}

/** A large photo of a person. The place around it needs a size and "relative". */
export function PersonPhoto({ photoId, alt, figureHeight }: Props) {
  const url = usePhotoUrl(photoId);
  const [ratio, setRatio] = useState<number | null>(null);
  const figure = ratio !== null && isFigure(ratio);
  if (!url) return null;
  return (
    <img
      src={url}
      alt={alt}
      onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)}
      className={`absolute max-w-none ${ratio === null ? 'opacity-0' : ''} ${figure ? 'left-1/2 -translate-x-1/2' : 'inset-0 size-full object-cover object-top'}`}
      style={figure ? { height: figureHeight, top: `max(8px, calc(50% - ${figureHeight / 2}px))` } : undefined}
    />
  );
}
