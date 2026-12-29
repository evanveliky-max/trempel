import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { YOU_ID } from '../domain/people';
import { useApp } from '../state/store';
import { Icon } from '../ui/Icon';
import { Avatar } from './Avatar';
import { displayName } from './displayName';

/** Who the whole app is styling for. The feed uses the large button. */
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
        className={`box-border flex items-center justify-between rounded-[26px] border border-border bg-surface pr-2.5 pl-[5px] text-muted ${
          large ? 'h-13 w-19' : 'h-11 w-17'
        }`}
      >
        <Avatar key={active.photoId} person={active} size={large ? 40 : 32} />
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <>
          <button type="button" tabIndex={-1} aria-label={t('closeMenu')} onClick={close} className="fixed inset-0 z-10 cursor-default!" />
          <div
            className={`absolute right-0 z-20 box-border flex w-64 flex-col rounded-xl border border-line bg-[#09090b] pt-4 pb-2.5 shadow-[0_16px_40px_rgba(0,0,0,.5)] ${
              large ? 'top-15' : 'top-13'
            }`}
          >
            <div className="px-4 pb-2 text-[11px]/[14px] font-semibold tracking-[.12em] text-[#8b8b95] uppercase">{t('stylingFor')}</div>
            {people.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={p.id === active.id}
                onClick={() => {
                  setActivePerson(p.id);
                  close();
                }}
                className="grid min-h-[46px] grid-cols-[28px_minmax(0,1fr)_20px] items-center gap-2.5 px-3.5 py-1 text-left"
              >
                <Avatar person={p} size={28} />
                <span className="flex flex-col">
                  <span className="truncate text-sm/[18px] font-medium">{displayName(p, t)}</span>
                  <span className="truncate text-xs/4 text-muted">{p.id === YOU_ID ? t('yourProfile') : p.relationship}</span>
                </span>
                {p.id === active.id && <Icon name="check" size={18} />}
              </button>
            ))}
            <div className="mx-[7px] my-1.5 h-px bg-line" />
            <Link to="/profile?tab=data" onClick={() => setOpen(false)} className="flex h-11 items-center gap-2.5 px-4 text-sm font-medium text-[#d4d4d8]">
              <Icon name="settings" size={16} />
              {t('settings')}
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
