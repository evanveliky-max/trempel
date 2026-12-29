import { useCallback, type ComponentProps } from 'react';

/** An <img> that can also show a picture which is not saved anywhere. */
export function Picture({ src, alt, ...rest }: Omit<ComponentProps<'img'>, 'src' | 'ref'> & { src: string | Blob; alt: string }) {
  const show = useCallback(
    (img: HTMLImageElement | null) => {
      if (!img) return;
      const url = typeof src === 'string' ? src : URL.createObjectURL(src);
      img.src = url;
      return () => {
        if (typeof src !== 'string') URL.revokeObjectURL(url);
      };
    },
    [src],
  );
  return <img ref={show} alt={alt} {...rest} />;
}
