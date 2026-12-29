import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router';
import { Icon } from '../ui/Icon';
import { PersonMenu } from './PersonMenu';

interface Props {
  title: string;
  /** Page to go to when there is nothing to go back to, for example after a direct link. */
  back?: string;
  /** Called before going back. The arrow then always leads to `back`, because the page before may need what this undoes. */
  onBack?(): void;
  right?: ReactNode;
}

export function PageHeader({ title, back, onBack, right = <PersonMenu /> }: Props) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { key } = useLocation();
  return (
    <header className="shrink-0 pt-[env(safe-area-inset-top)]">
      <div className={`mx-auto box-content flex min-h-13 max-w-[1080px] items-center gap-1 pt-2 pr-3 pb-1 ${back ? 'pl-1' : 'pl-4'}`}>
        {back && (
          <Link
            to={back}
            aria-label={t('back')}
            onClick={(e) => {
              if (onBack) {
                e.preventDefault();
                onBack();
                void navigate(back, { replace: true });
                return;
              }
              if (key === 'default') return; // first page of this visit
              e.preventDefault();
              void navigate(-1);
            }}
            className="grid h-13 w-12 shrink-0 place-items-center text-white"
          >
            <Icon name="back" />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-[22px]/[28px] font-semibold tracking-[-0.02em]">{title}</h1>
        {right}
      </div>
    </header>
  );
}
