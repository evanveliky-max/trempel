import { useTranslation } from 'react-i18next';
import type { OutfitPhoto, Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';
import { LoadingImage } from '../../ui/LoadingImage';
import { OpenPicture } from '../../ui/OpenPicture';

interface Props {
  photo: OutfitPhoto;
  /** Of the outfit, over the large picture. */
  title: string;
  products: Product[];
  onPick(productId: string): void;
}

/** On a high screen the photo grows only so far: wider, its sides with the prices would be cut off. The rest stays free at the top, behind the person menu. */
const WIDEST = 120;

/** Like object-cover, but the buttons move together with the photo. A photo that is too high loses the same at the top and at the bottom. */
const cover = (ratio: number) => ({
  width: `clamp(100cqw, ${ratio * 100}cqh, ${WIDEST}cqw)`,
  bottom: `min(0px, 50cqh - ${50 / ratio}cqw)`,
});

/** The outfit on a person. The prices are part of the photo, over each lies a button that shows nothing itself. A tap elsewhere opens the photo. */
export function WornOutfit({ photo, title, products, onPick }: Props) {
  const { t, i18n } = useTranslation('feed');
  const { url, ratio, tags } = photo;
  return (
    <div className="absolute inset-0 [container-type:size]">
      <div className="absolute left-1/2 -translate-x-1/2" style={{ ...cover(ratio), aspectRatio: ratio }}>
        <LoadingImage hanger={84} src={url} alt="" loading="lazy" className="size-full" />
        <OpenPicture src={url} title={title} />
        {products.map((p) => {
          const tag = tags.find((x) => x.productId === p.id);
          if (!tag) return null;
          return (
            <button
              key={p.id}
              type="button"
              aria-label={t('showItem', { name: p.name, price: formatPrice(p.priceCents, i18n.language) })}
              onClick={() => onPick(p.id)}
              className="absolute h-11 min-w-11 -translate-y-1/2 rounded-full"
              style={{ left: `${tag.left * 100}%`, width: `${(tag.right - tag.left) * 100}%`, top: `${tag.y * 100}%` }}
            />
          );
        })}
      </div>
    </div>
  );
}
