import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { displayName } from '../../app/displayName';
import { PersonPhoto } from '../../app/PersonPhoto';
import { MAX_PEOPLE, YOU_ID } from '../../domain/people';
import { useApp } from '../../state/store';
import { LinkButton } from '../../ui/Button';
import { Icon } from '../../ui/Icon';

export function PeopleTab() {
  const { t } = useTranslation('profile');
  const { t: common } = useTranslation();
  const { people, activePersonId, setActivePerson } = useApp();
  return (
    <>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-4.5">
        {people.map((p) => {
          const on = p.id === activePersonId;
          const name = displayName(p, common);
          return (
            <div key={p.id} className="relative min-w-0">
              <button type="button" aria-pressed={on} onClick={() => setActivePerson(p.id)} className="block w-full rounded-[22px] text-left">
                <span
                  className={`relative grid h-47.5 place-items-center overflow-hidden rounded-[22px] ${p.photoId ? 'bg-photo' : 'bg-surface text-muted'} ${
                    on ? 'after:absolute after:inset-0 after:rounded-[22px] after:border-3 after:border-primary' : ''
                  }`}
                >
                  {p.photoId ? (
                    <PersonPhoto key={p.photoId} photoId={p.photoId} alt="" figureHeight={p.id === YOU_ID ? 172 : 560} />
                  ) : (
                    <Icon name="person" size={40} stroke={1.6} />
                  )}
                  {on && (
                    <span className="absolute top-2.5 right-2.5 grid size-7.5 place-items-center rounded-full bg-primary text-on-primary">
                      <Icon name="check" size={16} stroke={2.6} />
                    </span>
                  )}
                </span>
                <span className="block min-h-10.5 pt-2.5 pr-11.5">
                  <span className="block truncate text-base/[21px] font-semibold">{name}</span>
                  <span className="block truncate text-[15px]/5 text-muted">{p.id === YOU_ID ? common('yourProfile') : p.relationship}</span>
                </span>
              </button>
              <Link to={`/profile/${p.id}`} aria-label={t('edit', { name })} className="pill-40 absolute top-50 right-0 grid w-11 place-items-center rounded-full bg-surface">
                <Icon name="edit" size={16} />
              </Link>
            </div>
          );
        })}
      </div>
      {people.length < MAX_PEOPLE && (
        <LinkButton to="/profile/new">
          <Icon name="plus" size={18} />
          {t('addPerson')}
        </LinkButton>
      )}
    </>
  );
}
