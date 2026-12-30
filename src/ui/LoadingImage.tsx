import { useState, type ComponentProps } from 'react';
import { Hanger } from './Hanger';

/** An <img> with a hanger in its place until it is there. The element around it needs "relative". */
export function LoadingImage({ src, alt, hanger, ...rest }: Omit<ComponentProps<'img'>, 'src' | 'onLoad' | 'onError'> & { src: string; alt: string; hanger: number }) {
  // The address, not a yes or no: another picture in the same place loads again.
  const [settled, setSettled] = useState<string | null>(null);
  const settle = () => setSettled(src);
  return (
    <>
      {settled !== src && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center text-primary">
          <Hanger size={hanger} />
        </span>
      )}
      <img src={src} alt={alt} onLoad={settle} onError={settle} {...rest} />
    </>
  );
}
