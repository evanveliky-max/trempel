import type { Product } from '../domain/types';
import { LoadingImage } from './LoadingImage';

/** Product picture, as large as fits into w x h. */
export function ProductThumb({ product, size: { w, h }, alt = '' }: { product: Product; size: { w: number; h: number }; alt?: string }) {
  const { url, ratio } = product.image;
  const width = Math.min(w, h * ratio);
  return (
    <span className="relative block shrink-0" style={{ width, height: width / ratio }}>
      <LoadingImage hanger={22} src={url} alt={alt} className="size-full" />
    </span>
  );
}
