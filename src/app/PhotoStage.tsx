import { useState, type ReactNode } from 'react';
import { usePhotoUrl } from './usePhotoUrl';
import { isFigure } from './figure';

interface Props {
  photoId: string;
  alt: string;
  className?: string;
  /** Lies on the picture itself and has its size. */
  children?: ReactNode;
  /** Lies on the whole box. */
  over?: ReactNode;
}

/** Large picture of a person. A drawn figure stands where the design has it, a photo is as large as the box allows. */
export function PhotoStage({ photoId, alt, className = '', children, over }: Props) {
  const url = usePhotoUrl(photoId);
  const [ratio, setRatio] = useState<number | null>(null);
  const place = ratio && (isFigure(ratio) ? { height: '84cqh', top: '2.8cqh', aspectRatio: ratio } : { width: `min(100cqw, ${100 * ratio}cqh)`, bottom: 0, top: 0, aspectRatio: ratio });
  return (
    <div className={`relative w-full overflow-hidden rounded-[20px] bg-photo [container-type:size] ${className}`}>
      <div className={`absolute inset-x-0 m-auto ${place ? (isFigure(ratio!) ? 'mt-0' : '') : 'opacity-0'}`} style={place || undefined}>
        {url && <img src={url} alt={alt} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className="size-full" />}
        {children}
      </div>
      {over}
    </div>
  );
}
