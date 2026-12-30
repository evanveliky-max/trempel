import { useState, type ComponentProps } from 'react';
import { Hanger } from './Hanger';

/** An <img> with a hanger in its place until it is there. If it cannot be loaded, a grey hanger stays and does not move. The element around it needs "relative". */
export function LoadingImage({ src, alt, hanger, className = '', ...rest }: Omit<ComponentProps<'img'>, 'src' | 'onLoad' | 'onError'> & { src: string; alt: string; hanger: number }) {
  // With the address: another picture in the same place loads again.
  const [settled, setSettled] = useState<{ src: string; failed: boolean } | null>(null);
  const state = settled?.src !== src ? 'loading' : settled.failed ? 'failed' : 'ready';
  return (
    <>
      {state !== 'ready' && (
        <span className={`pointer-events-none absolute inset-0 grid place-items-center ${state === 'failed' ? 'text-muted' : 'text-primary'}`}>
          <Hanger size={hanger} still={state === 'failed'} />
        </span>
      )}
      <img
        src={src}
        alt={alt}
        onLoad={() => setSettled({ src, failed: false })}
        onError={() => setSettled({ src, failed: true })}
        className={`${className} ${state === 'failed' ? 'opacity-0' : ''}`} // hides the browser's own broken picture
        {...rest}
      />
    </>
  );
}
