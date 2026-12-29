import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { Icon } from '../ui/Icon';
import { PersonMenu } from './PersonMenu';
import { useBack } from './useBack';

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
  const goBack = useBack(back ?? '/');
  return (
    <header className="shrink-0 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto box-border flex min-h-14.5 max-w-[1080px] items-center gap-2.5 px-4">
        {back && (
          <Link
            to={back}
            aria-label={t('back')}
            onClick={(e) => {
              e.preventDefault();
              if (!onBack) return goBack();
              onBack();
              void navigate(back, { replace: true });
            }}
            className="pill-40 grid w-11 shrink-0 place-items-center rounded-full bg-surface"
          >
            <Icon name="back" size={19} />
          </Link>
        )}
        <h1 className="min-w-0 flex-1 truncate text-2xl/8 font-semibold tracking-[-0.02em]">{title}</h1>
        {right}
      </div>
    </header>
  );
}
