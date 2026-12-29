import type { Product } from '../domain/types';

/** Product picture, as large as fits into w x h. */
export function ProductThumb({ product, size: { w, h }, alt = '' }: { product: Product; size: { w: number; h: number }; alt?: string }) {
  const { url, ratio } = product.image;
  const width = Math.min(w, h * ratio);
  return <img src={url} alt={alt} style={{ width, height: width / ratio }} />;
}
