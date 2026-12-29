import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { useApp } from '../state/store';
import { Icon } from '../ui/Icon';

const TABS = [
  { icon: 'feed', to: '/', text: 'nav.feed', section: '' },
  { icon: 'chat', to: '/chat', text: 'nav.chat', section: 'chat' },
  { icon: 'search', to: '/catalog', text: 'nav.catalog', section: 'catalog' },
  { icon: 'wand', to: '/try-on', text: 'nav.tryOn', section: 'try-on' },
] as const;

/** The account has no tab: the menu with the face leads there. */
export function BottomNav() {
  const { t } = useTranslation();
  const section = useLocation().pathname.split('/')[1] ?? '';
  const picked = useApp((s) => s.picks.length);
  return (
    <nav aria-label={t('nav.main')} className="shrink-0 bg-bg px-1 pt-[7px] pb-[calc(7px+env(safe-area-inset-bottom))]">
      <div className="flex justify-center gap-1">
        {TABS.map(({ icon, to, text, section: own }) => {
          const current = own === section;
          const count = own === 'try-on' ? picked : 0;
          return (
            <Link
              key={to}
              to={to}
              aria-label={count > 0 ? undefined : t(text)}
              aria-current={current ? 'page' : undefined}
              className={`flex h-11 min-w-0 items-center gap-2 rounded-full text-[15px] font-semibold ${current ? 'bg-control px-4 text-text' : 'shrink-0 px-3.5 text-muted'}`}
            >
              <Icon name={icon} size={21} stroke={1.9} className="shrink-0" />
              {(current || count > 0) && <span className={current ? 'truncate' : 'sr-only'}>{t(text)} </span>}
              {count > 0 && (
                <>
                  <span className="h-4.5 min-w-4.5 shrink-0 rounded-full bg-primary px-1 text-center text-xs/[18px] text-on-primary">{count}</span>
                  <span className="sr-only"> {t('nav.pieces', { count })}</span>
                </>
              )}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
