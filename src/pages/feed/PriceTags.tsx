import { useTranslation } from 'react-i18next';
import { tagColors } from '../../domain/tagColors';
import type { Figure, Product } from '../../domain/types';
import { formatPrice } from '../../i18n/format';

interface Props {
  figure: Figure;
  products: Product[];
  onPick(productId: string): void;
}

/** Price labels with a thin line to the product on the figure. */
export function PriceTags({ figure, products, onPick }: Props) {
  const { t, i18n } = useTranslation('feed');
  const { plate, text } = tagColors(figure.background);
  return (
    <>
      <svg
        viewBox="50 0 220 624"
        fill="none"
        strokeLinecap="round"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full overflow-visible"
      >
        {figure.tags.map(({ productId, line }) => {
          const [, x, y] = line.match(/^M([\d.]+) ([\d.]+)/) ?? [];
          return (
            <g key={productId}>
              <path d={line} stroke="#0d0d0d" strokeOpacity=".16" strokeWidth="1.6" />
              <path d={line} stroke="#ffffff" strokeOpacity=".7" strokeWidth=".8" />
              <circle cx={x} cy={y} r="2" fill="#ffffff" fillOpacity=".9" />
            </g>
          );
        })}
      </svg>
      {figure.tags.map(({ productId, side, x, y }) => {
        const product = products.find((p) => p.id === productId);
        if (!product) return null;
        const price = formatPrice(product.priceCents, i18n.language);
        return (
          <button
            key={productId}
            type="button"
            aria-label={t('showItem', { name: product.name, price })}
            onClick={() => onPick(productId)}
            className={`absolute flex h-11 min-w-11 -translate-y-1/2 items-center ${side === 'left' ? '-translate-x-full justify-end' : 'justify-start'}`}
            style={{ left: `${x}%`, top: `${y}%` }}
          >
            <span className="h-5 rounded-[5px] px-1.5 text-xs/5 font-medium" style={{ background: plate, color: text }}>
              {price}
            </span>
          </button>
        );
      })}
    </>
  );
}
