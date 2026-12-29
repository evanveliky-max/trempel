import { useState, type ReactNode, type Ref } from 'react';
import { useTranslation } from 'react-i18next';
import { displayName } from '../../app/displayName';
import { cleanName, YOU_ID } from '../../domain/people';
import { AGE_GROUPS, AUDIENCES, CONDITIONS, type Person, type Style } from '../../domain/types';
import { PhotoBlock } from '../../photo/PhotoBlock';
import { Chip } from '../../ui/Chip';
import { Icon } from '../../ui/Icon';
import { Stepper } from '../../ui/Stepper';
import { RowField } from '../../ui/TextField';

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

  return (
    <>
      <PhotoBlock
        photoId={person.photoId}
        alt={isYou ? t('tryOn:yourPhoto') : name ? t('tryOn:photoOf', { name }) : t('tryOn:photo')}
        // As in the design: you see yourself whole, the others closer.
        figureHeight={isYou ? 104 : 330}
        onChange={(photoId) => onChange({ photoId })}
        onReading={onReadingPhoto}
      />
      {!isYou && (
        <div className="flex flex-col gap-2.5">
          <RowField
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
          <RowField
            label={t('relationship')}
            autoComplete="off"
            value={person.relationship}
            onChange={(text) => onChange({ relationship: cleanName(text) })}
          />
        </div>
      )}
      <Choice
        title={t('shoppingFor')}
        value={style.shoppingFor}
        options={([...AUDIENCES, 'any'] as const).map((value) => ({ value, label: t(`audience.${value}`) }))}
        onChange={(shoppingFor) => change({ shoppingFor })}
      />
      <Choice
        title={t('ageGroup')}
        value={style.ageGroup}
        options={AGE_GROUPS.map((value) => ({ value, label: t(`age.${value}`) }))}
        onChange={(ageGroup) => change({ ageGroup })}
      />
      <Section title={t('weather')}>
        <Stepper label={t('temperature')} value={style.temperatureC} onChange={(temperatureC) => change({ temperatureC })} />
        <div role="group" aria-label={t('conditions')} className="-mx-0.5 flex flex-wrap gap-x-1 gap-y-0.5">
          {CONDITIONS.map((c) => {
            const on = style.conditions.includes(c);
            return (
              <Chip key={c} pressed={on} onClick={() => change({ conditions: on ? style.conditions.filter((x) => x !== c) : [...style.conditions, c] })}>
                <Icon name={c} size={17} className="shrink-0" />
                <span className="truncate">{t(`condition.${c}`)}</span>
              </Chip>
            );
          })}
        </div>
      </Section>
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2.5 pt-1.5">
      <h2 className="text-[17px]/[23px] font-semibold">{title}</h2>
      {children}
    </section>
  );
}

interface ChoiceProps<T extends string> {
  title: string;
  value: T | null;
  options: { value: T; label: string }[];
  onChange(value: T | null): void;
}

/** One of a few. A tap on the chosen one takes it back. */
function Choice<T extends string>({ title, value, options, onChange }: ChoiceProps<T>) {
  return (
    <Section title={title}>
      <div role="group" aria-label={title} className="-mx-0.5 flex flex-wrap gap-x-1 gap-y-0.5">
        {options.map((o) => (
          <Chip key={o.value} pressed={o.value === value} onClick={() => onChange(o.value === value ? null : o.value)}>
            <span className="truncate">{o.label}</span>
          </Chip>
        ))}
      </div>
    </Section>
  );
}
