import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomNav } from './BottomNav';

interface Props {
  header: ReactNode;
  children?: ReactNode;
  /** Buttons that stay at the bottom of the screen. */
  bar?: ReactNode;
  nav?: boolean;
  /** The catalog may use more width than the other pages. */
  wide?: boolean;
}

/** Frame of every page except the feed. */
export function Shell({ header, children, bar, nav = true, wide = false }: Props) {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col">
      {header}
      <main className={`mx-auto box-border flex w-full flex-1 flex-col gap-5 px-4 pt-3 pb-6 ${wide ? 'max-w-[1080px]' : 'max-w-[600px]'}`}>
        {children}
      </main>
      <div className="sticky bottom-0">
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
