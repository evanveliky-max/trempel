import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Avatar } from '../../app/Avatar';
import { displayName } from '../../app/displayName';
import type { Person } from '../../domain/types';
import { Icon } from '../../ui/Icon';

interface Props {
  people: Person[];
  /** null: the other photo. */
  chosenId: string | null;
  otherPhotoId: string | null;
  onPerson(id: string): void;
  onOther(): void;
}

export function WhoPicker({ people, chosenId, otherPhotoId, onPerson, onOther }: Props) {
  const { t } = useTranslation('tryOn');
  const { t: common } = useTranslation();
  return (
    <section role="group" aria-labelledby="who" className="flex flex-col gap-3.5">
      <h2 id="who" className="text-[19px]/6 font-semibold">
        {t('who')}
      </h2>
      <div className="-mx-[9px] flex flex-wrap gap-x-2.5 gap-y-4">
        {people.map((p) => (
          <Tile key={p.id} on={p.id === chosenId} onClick={() => onPerson(p.id)} face={<Avatar key={p.photoId} person={p} size={68} />}>
            <span className="max-w-full truncate">{displayName(p, common)}</span>
          </Tile>
        ))}
        <Tile
          on={chosenId === null}
          onClick={onOther}
          face={
            otherPhotoId ? (
              <Avatar key={otherPhotoId} person={{ photoId: otherPhotoId }} size={68} />
            ) : (
              <span className="box-border grid size-17 place-items-center rounded-full border-[1.5px] border-dashed border-[#7a7a84] text-[#d4d4d8]">
                <Icon name="upload" />
              </span>
            )
          }
        >
          {t('otherPhoto')}
        </Tile>
      </div>
    </section>
  );
}

function Tile({ on, onClick, face, children }: { on: boolean; onClick(): void; face: ReactNode; children: ReactNode }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick} className="flex w-25 flex-col items-center gap-2 text-center text-base/[22px] font-medium">
      <span className={`relative box-border grid size-[82px] place-items-center rounded-full border-2 ${on ? 'border-primary' : 'border-transparent'}`}>
        {face}
        {on && (
          <span className="absolute -right-1 -bottom-0.5 grid size-7 place-items-center rounded-full bg-primary text-on-primary">
            <Icon name="check" size={17} stroke={2.8} />
          </span>
        )}
      </span>
      {children}
    </button>
  );
}
