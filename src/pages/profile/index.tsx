import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { DataTab } from './DataTab';
import { LikedTab } from './LikedTab';
import { PeopleTab } from './PeopleTab';

const TABS = ['people', 'liked', 'data'] as const;

export function ProfilePage() {
  const { t } = useTranslation(['profile', 'common']);
  const [params, setParams] = useSearchParams();
  // The tab is part of the address: coming back from another page shows the same one.
  const current = TABS.find((tab) => tab === params.get('tab')) ?? 'people';
  return (
    <Shell header={<PageHeader title={t('common:title.profile')} />}>
      <div role="group" aria-label={t('sections')} className="grid h-11 shrink-0 grid-cols-3 rounded-full bg-surface">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            aria-pressed={tab === current}
            onClick={() => setParams(tab === 'people' ? {} : { tab }, { replace: true })}
            className={`pill-36 min-w-0 truncate rounded-full px-1 text-[15px] font-semibold ${tab === current ? 'bg-raised' : 'text-muted'}`}
          >
            {t(`tab.${tab}`)}
          </button>
        ))}
      </div>
      {current === 'people' && <PeopleTab />}
      {current === 'liked' && <LikedTab />}
      {current === 'data' && <DataTab />}
    </Shell>
  );
}
