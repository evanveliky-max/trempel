import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useBack } from '../../app/useBack';
import { EMPTY_STYLE } from '../../domain/people';
import type { Person } from '../../domain/types';
import { useApp } from '../../state/store';
import { Button } from '../../ui/Button';
import { PersonForm } from '../person/PersonForm';

export function NewPersonPage() {
  const { t } = useTranslation(['profile', 'common']);
  const back = useBack('/profile');
  const [person, setPerson] = useState<Omit<Person, 'id'>>({ name: '', relationship: '', style: EMPTY_STYLE, photoId: null });
  const [nameMissing, setNameMissing] = useState(false);
  const [readingPhoto, setReadingPhoto] = useState(false);
  const name = useRef<HTMLInputElement>(null);
  const saved = useRef(false);

  // A photo that was replaced, or left on this page without saving, belongs to nobody.
  const { photoId } = person;
  useEffect(() => {
    if (photoId) return () => useApp.getState().dropPhoto(photoId);
  }, [photoId]);

  const save = () => {
    if (saved.current) return; // a double tap
    if (!person.name) {
      setNameMissing(true);
      name.current?.focus();
      return;
    }
    saved.current = true;
    useApp.getState().addPerson(person);
    back();
  };

  return (
    <Shell
      header={<PageHeader title={t('common:title.newPerson')} back="/profile" />}
      bar={
        <Button look="primary" disabled={readingPhoto} onClick={save}>
          {t('save')}
        </Button>
      }
    >
      <PersonForm
        person={person}
        onChange={(change) => setPerson((p) => ({ ...p, ...change }))}
        nameMissing={nameMissing}
        nameRef={name}
        onReadingPhoto={setReadingPhoto}
        onName={(next) => {
          setPerson((p) => ({ ...p, name: next }));
          if (next) setNameMissing(false);
        }}
      />
    </Shell>
  );
}
