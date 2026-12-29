import { useId, useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { displayName } from '../../app/displayName';
import { cleanName, YOU_ID } from '../../domain/people';
import { AGE_GROUPS, AUDIENCES, CONDITIONS, type Person, type Style } from '../../domain/types';
import { PhotoBlock } from '../../photo/PhotoBlock';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { Select } from '../../ui/Select';
import { Stepper } from '../../ui/Stepper';
import { TextField } from '../../ui/TextField';

interface Props {
  person: Omit<Person, 'id'> & { id?: string };
  onChange(change: Partial<Omit<Person, 'id'>>): void;
  /** Says that the name is missing. */
  nameMissing: boolean;
  /** The text of the name field, also when it is empty and not saved. */
  onName(name: string): void;
  nameRef?: Ref<HTMLInputElement>;
  onReadingPhoto?(reading: boolean): void;
}

/** Photo, name, style and weather of a person. */
export function PersonForm({ person, onChange, nameMissing, onName, nameRef, onReadingPhoto }: Props) {
  const { t } = useTranslation(['profile', 'common', 'tryOn']);
  const { t: common } = useTranslation();
  const isYou = person.id === YOU_ID;
  const name = displayName({ ...person, id: person.id ?? '' }, common);
  const [typedName, setTypedName] = useState(person.name);
  const { style } = person;
  const change = (part: Partial<Style>) => onChange({ style: { ...style, ...part } });
  const conditions = useId();

  return (
    <>
      <PhotoBlock
        small
        photoId={person.photoId}
        title={t('photo')}
        alt={isYou || !name ? t(isYou ? 'tryOn:yourPhoto' : 'photo') : t('tryOn:photoOf', { name })}
        // As in the design: you see yourself whole, the others closer.
        figureHeight={isYou ? 150 : 462}
        onChange={(photoId) => onChange({ photoId })}
        onReading={onReadingPhoto}
      />
      {!isYou && (
        <Section>
          <TextField
            ref={nameRef}
            label={t('name')}
            error={nameMissing ? t('nameMissing') : undefined}
            autoComplete="off"
            value={typedName}
            onChange={(text) => {
              const next = cleanName(text);
              setTypedName(next);
              onName(next.trim());
            }}
          />
          <TextField
            label={t('relationship')}
            autoComplete="off"
            value={person.relationship}
            onChange={(text) => onChange({ relationship: cleanName(text) })}
          />
        </Section>
      )}
      <Section>
        <h2 className="text-[19px]/6 font-semibold">{t('style')}</h2>
        <Select
          label={t('shoppingFor')}
          hint={t('shoppingForHint')}
          value={style.shoppingFor ?? ''}
          options={[{ value: '', label: t('common:notSet') }, ...([...AUDIENCES, 'any'] as const).map((value) => ({ value, label: t(`audience.${value}`) }))]}
          onChange={(value) => change({ shoppingFor: value || null })}
        />
        <Select
          label={t('ageGroup')}
          hint={t('ageGroupHint')}
          value={style.ageGroup ?? ''}
          options={[{ value: '', label: t('common:notSet') }, ...AGE_GROUPS.map((value) => ({ value, label: t(`age.${value}`) }))]}
          onChange={(value) => change({ ageGroup: value || null })}
        />
      </Section>
      <Section>
        <div className="flex items-center gap-2.5">
          <Icon name="weather" />
          <h2 className="text-[19px]/6 font-semibold">{t('weather')}</h2>
        </div>
        <Stepper label={t('temperature')} value={style.temperatureC} onChange={(temperatureC) => change({ temperatureC })} />
        <div className="flex flex-col gap-2">
          <div id={conditions} className="text-base/[22px] font-medium">
            {t('conditions')}
          </div>
          <div role="group" aria-labelledby={conditions} className="grid grid-cols-2 gap-2">
            {CONDITIONS.map((c) => {
              const on = style.conditions.includes(c);
              return (
                <Chip
                  key={c}
                  pressed={on}
                  className="h-12 px-2 text-base"
                  onClick={() => change({ conditions: on ? style.conditions.filter((x) => x !== c) : [...style.conditions, c] })}
                >
                  <Icon name={c} size={20} className="shrink-0" />
                  <span className="truncate">{t(`condition.${c}`)}</span>
                </Chip>
              );
            })}
          </div>
        </div>
      </Section>
    </>
  );
}

export function Section({ children }: { children: ReactNode }) {
  return <section className="flex flex-col gap-3.5 border-t border-line pt-[22px]">{children}</section>;
}
