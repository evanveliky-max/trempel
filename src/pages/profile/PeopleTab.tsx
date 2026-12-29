import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { displayName } from '../../app/displayName';
import { PersonPhoto } from '../../app/PersonPhoto';
import { MAX_PEOPLE, YOU_ID } from '../../domain/people';
import { useApp } from '../../state/store';
import { Icon } from '../../ui/Icon';

export function PeopleTab() {
  const { t } = useTranslation('profile');
  const { t: common } = useTranslation();
  const { people, activePersonId, setActivePerson } = useApp();
  return (
    <div className="grid grid-cols-2 gap-3">
      {people.map((p) => {
        const on = p.id === activePersonId;
        const name = displayName(p, common);
        return (
          <div key={p.id} className={`relative min-w-0 rounded-[20px] border-2 bg-sheet ${on ? 'border-primary' : 'border-line'}`}>
            <button type="button" aria-pressed={on} onClick={() => setActivePerson(p.id)} className="block w-full rounded-[18px] text-left">
              <span className={`relative grid h-54 place-items-center overflow-hidden rounded-t-[18px] ${p.photoId ? 'bg-photo' : 'bg-control text-muted'}`}>
                {p.photoId ? (
                  <PersonPhoto key={p.photoId} photoId={p.photoId} alt="" figureHeight={p.id === YOU_ID ? 193 : 624} />
                ) : (
                  <Icon name="person" size={40} stroke={1.6} />
                )}
                {on && (
                  <span className="absolute top-2.5 right-2.5 grid size-7 place-items-center rounded-full bg-bg text-white">
                    <Icon name="check" size={17} stroke={2.8} />
                  </span>
                )}
              </span>
              <span className="block py-2.5 pr-[50px] pl-3">
                <span className="block truncate text-[17px]/[22px] font-semibold">{name}</span>
                {/* The space keeps the cards equally high when there is nothing to say. */}
                <span className="block truncate text-sm/[19px] text-muted">{(p.id === YOU_ID ? common('yourProfile') : p.relationship) || ' '}</span>
              </span>
            </button>
            <Link
              to={`/profile/${p.id}`}
              aria-label={t('edit', { name })}
              className="absolute right-0.5 bottom-2 grid size-[46px] place-items-center rounded-[14px] text-[#d4d4d8]"
            >
              <Icon name="edit" size={19} />
            </Link>
          </div>
        );
      })}
      {people.length < MAX_PEOPLE && (
        <Link
          to="/profile/new"
          className="box-border flex h-30 flex-col items-center justify-center gap-1.5 rounded-[20px] border-[1.5px] border-dashed border-[#63636c] px-2 text-center text-base font-medium"
        >
          <Icon name="plus" />
          {t('addPerson')}
        </Link>
      )}
    </div>
  );
}
