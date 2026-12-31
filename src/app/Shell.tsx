import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomNav } from './BottomNav';
import { ToTop } from './ToTop';
import { useScrollPlace } from './useScrollPlace';

interface Props {
  header: ReactNode;
  children?: ReactNode;
  /** Buttons that stay at the bottom of the screen. */
  bar?: ReactNode;
  nav?: boolean;
  /** The catalog may use more width than the other pages. */
  wide?: boolean;
  /** A button back to the top, once the page is scrolled down by more than a screen. */
  toTop?: boolean;
}

/**
 * Frame of every page except the feed. Only the part above the bar scrolls, never the page itself: then the browser of a
 * phone would move its own bars, and everything at the bottom of the screen would tremble.
 */
export function Shell({ header, children, bar, nav = true, wide = false, toTop = false }: Props) {
  const { t } = useTranslation();
  const { ref: scrollRef, onScroll } = useScrollPlace();
  const [far, setFar] = useState(false);
  return (
    <div className="flex h-dvh flex-col">
      {/* "relative" keeps hidden texts inside, they would make the page itself longer. */}
      <div
        ref={scrollRef}
        onScroll={(e) => {
          onScroll(e);
          if (toTop && e.target === e.currentTarget) setFar(e.currentTarget.scrollTop > e.currentTarget.clientHeight);
        }}
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div className="flex min-h-full flex-col">
          {header}
          <main className={`mx-auto box-border flex w-full flex-1 flex-col gap-4 px-4 pt-1 pb-6 ${wide ? 'max-w-[1080px]' : 'max-w-[600px]'}`}>
            {children}
          </main>
        </div>
      </div>
      <div className="relative shrink-0">
        {toTop && far && <ToTop scroller={() => scrollRef.current} />}
        {bar && (
          <section aria-label={t('actions')} className="bg-bg">
            <div className={`mx-auto box-border flex max-w-[600px] flex-col gap-2.5 px-4 pt-2.5 ${nav ? 'pb-1' : 'pb-[calc(16px+env(safe-area-inset-bottom))]'}`}>
              {bar}
            </div>
          </section>
        )}
        {nav && <BottomNav />}
      </div>
    </div>
  );
}
