import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router';
import { Icon } from '../ui/Icon';

const TABS = [
  { icon: 'feed', to: '/', text: 'nav.feed', sections: [''] },
  { icon: 'chat', to: '/chat', text: 'nav.chat', sections: ['chat'] },
  { icon: 'catalog', to: '/catalog', text: 'nav.catalog', sections: ['catalog'] },
  { icon: 'person', to: '/profile', text: 'nav.you', sections: ['profile', 'card', 'restore'] },
] as const;

export function BottomNav() {
  const { t } = useTranslation();
  const section = useLocation().pathname.split('/')[1] ?? '';
  return (
    <nav aria-label={t('nav.main')} className="shrink-0 bg-bg pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-center gap-1">
        {TABS.map(({ icon, to, text, sections }) => {
          const current = (sections as readonly string[]).includes(section);
          return (
            <Link
              key={to}
              to={to}
              aria-label={t(text)}
              aria-current={current ? 'page' : undefined}
              className={`grid h-[46px] w-[62px] place-items-center ${current ? 'text-white' : 'text-[#8f8f98]'}`}
            >
              <span className={`grid h-[34px] w-[54px] place-items-center rounded-[17px] ${current ? 'bg-[#2b2b2e]' : ''}`}>
                <Icon name={icon} size={22} stroke={1.9} filled={current} />
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
