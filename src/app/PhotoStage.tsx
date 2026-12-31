import { useState, type ReactNode } from 'react';
import { OpenPicture } from '../ui/OpenPicture';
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
  /** With a title, a tap opens the photo over the whole screen. */
  title?: string;
}

/** Large picture of a person. A drawn figure stands where the design has it, a photo is as large as the box allows. */
export function PhotoStage({ photoId, alt, className = '', children, over, title }: Props) {
  const found = usePhotoUrl(photoId);
  // The old picture stays until the new one is there, so that nothing flickers.
  const [url, setUrl] = useState(found);
  if (found && found !== url) setUrl(found);
  const [ratio, setRatio] = useState<number | null>(null);
  const place = ratio && (isFigure(ratio) ? { height: 'calc(100cqh - 80px)', top: 14, aspectRatio: ratio } : { width: `min(100cqw, ${100 * ratio}cqh)`, bottom: 0, top: 0, aspectRatio: ratio });
  return (
    <div className={`relative w-full overflow-hidden rounded-[28px] bg-photo [container-type:size] ${className}`}>
      <div className={`absolute inset-x-0 m-auto ${place ? (isFigure(ratio!) ? 'mt-0' : '') : 'opacity-0'}`} style={place || undefined}>
        {url && <img src={url} alt={alt} onLoad={(e) => setRatio(e.currentTarget.naturalWidth / e.currentTarget.naturalHeight)} className="size-full" />}
        {url && title && <OpenPicture src={url} title={title} />}
        {children}
      </div>
      {over}
    </div>
  );
}
