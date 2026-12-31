import { useTranslation } from 'react-i18next';
import { Icon } from '../ui/Icon';

/** A white circle above the bar that scrolls the page back to the top: smoothly, or at once when motion is reduced. */
export function ToTop({ scroller }: { scroller: () => HTMLElement | null }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      aria-label={t('toTop')}
      onClick={() => {
        const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
        scroller()?.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
      }}
      className="absolute right-4 bottom-full mb-4 flex size-12 items-center justify-center rounded-full bg-surface shadow-[0_2px_12px_rgba(0,0,0,.15)]"
    >
      {/* The icons have no arrow up: the arrow back, turned. */}
      <Icon name="back" size={20} className="rotate-90" />
    </button>
  );
}
