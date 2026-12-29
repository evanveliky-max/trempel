import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomNav } from './BottomNav';
import { useScrollPlace } from './useScrollPlace';

interface Props {
  header: ReactNode;
  children?: ReactNode;
  /** Buttons that stay at the bottom of the screen. */
  bar?: ReactNode;
  nav?: boolean;
  /** The catalog may use more width than the other pages. */
  wide?: boolean;
}

/**
 * Frame of every page except the feed. Only the part above the bar scrolls, never the page itself: then the browser of a
 * phone would move its own bars, and everything at the bottom of the screen would tremble.
 */
export function Shell({ header, children, bar, nav = true, wide = false }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex h-dvh flex-col">
      {/* "relative" keeps hidden texts inside, they would make the page itself longer. */}
      <div {...useScrollPlace()} className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div className="flex min-h-full flex-col">
          {header}
          <main className={`mx-auto box-border flex w-full flex-1 flex-col gap-5 px-4 pt-3 pb-6 ${wide ? 'max-w-[1080px]' : 'max-w-[600px]'}`}>
            {children}
          </main>
        </div>
      </div>
      <div className="shrink-0">
        {bar && (
          <section aria-label={t('actions')} className="border-t border-[#242427] bg-bg">
            <div className={`mx-auto box-border flex max-w-[600px] flex-col gap-2.5 px-4 pt-3 ${nav ? 'pb-3' : 'pb-[calc(16px+env(safe-area-inset-bottom))]'}`}>
              {bar}
            </div>
          </section>
        )}
        {nav && <BottomNav />}
      </div>
    </div>
  );
}
