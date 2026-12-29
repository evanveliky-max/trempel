import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { YOU_ID } from '../domain/people';
import { useApp } from '../state/store';
import { Icon } from '../ui/Icon';
import { Avatar } from './Avatar';
import { displayName } from './displayName';

/** Who the whole app is styling for, and the way to the account. The feed uses the large button. */
export function PersonMenu({ large = false }: { large?: boolean }) {
  const { t } = useTranslation();
  const { people, activePersonId, setActivePerson } = useApp();
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const active = people.find((p) => p.id === activePersonId) ?? people[0]!;

  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="relative shrink-0">
      <button
        ref={button}
        type="button"
        aria-label={t('stylingForMenu')}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={`flex items-center gap-2 rounded-full pr-2.5 text-muted ${large ? 'h-11 bg-bg pl-1.5' : 'pill-40 bg-surface pl-1'}`}
      >
        <Avatar key={active.photoId} person={active} size={32} />
        <Icon name="chevronDown" size={15} />
      </button>
      {open && (
        <>
          <button type="button" tabIndex={-1} aria-label={t('closeMenu')} onClick={close} className="fixed inset-0 z-10 cursor-default! bg-black/40" />
          <div className="absolute top-12 right-0 z-20 box-border flex w-68 flex-col rounded-[28px] bg-surface p-2 shadow-[0_18px_50px_rgba(0,0,0,.3)]">
            <div className="px-3 pt-2 pb-1.5 text-[15px]/5 text-muted">{t('stylingFor')}</div>
            <div className="max-h-[44dvh] overflow-y-auto overscroll-contain [scrollbar-width:none]">
              {people.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  aria-pressed={p.id === active.id}
                  onClick={() => {
                    setActivePerson(p.id);
                    close();
                  }}
                  className="flex h-15 w-full items-center gap-3 rounded-[18px] px-3 text-left -outline-offset-3 hover:bg-control"
                >
                  <Avatar person={p} size={40} />
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-[17px]/[22px] font-semibold">{displayName(p, t)}</span>
                    <span className="truncate text-[15px]/5 text-muted">{p.id === YOU_ID ? t('yourProfile') : p.relationship}</span>
                  </span>
                  {p.id === active.id && <Icon name="check" size={21} stroke={2.4} className="shrink-0" />}
                </button>
              ))}
            </div>
            <div className="mx-3 my-[7px] h-px shrink-0 bg-line" />
            <Link to="/profile" onClick={() => setOpen(false)} className="flex h-13.5 shrink-0 items-center gap-3 rounded-[18px] px-3 text-[17px] font-medium hover:bg-control">
              <span className="grid w-10 place-items-center">
                <Icon name="settings" size={21} stroke={1.9} />
              </span>
              {t('account')}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
