import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { displayName } from '../../app/displayName';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useBack } from '../../app/useBack';
import { YOU_ID } from '../../domain/people';
import type { Person } from '../../domain/types';
import { useApp } from '../../state/store';
import { Button } from '../../ui/Button';
import { Confirm } from '../../ui/Confirm';
import { Icon } from '../../ui/Icon';
import { PersonForm } from './PersonForm';

export function PersonPage() {
  const { id } = useParams();
  const person = useApp((s) => s.people.find((p) => p.id === id));
  if (!person) return null; // just removed, the page is about to change
  return <Details key={person.id} person={person} />;
}

function Details({ person }: { person: Person }) {
  const { t } = useTranslation(['profile', 'common']);
  const { t: common } = useTranslation();
  const { updatePerson, removePerson } = useApp.getState();
  const storageOk = useApp((s) => s.storageOk);
  const back = useBack('/profile');
  const [nameMissing, setNameMissing] = useState(false);
  const [asking, setAsking] = useState(false);
  const name = displayName(person, common);

  return (
    <Shell header={<PageHeader title={name} back="/profile" />}>
      <PersonForm
        person={person}
        onChange={(change) => updatePerson(person.id, change)}
        nameMissing={nameMissing}
        onName={(next) => {
          setNameMissing(!next);
          if (next) updatePerson(person.id, { name: next }); // an empty name leaves the old one
        }}
      />
      <div className="flex flex-col gap-2 pt-1.5">
        <p className="text-[15px]/[21px] text-muted">{t(storageOk ? 'autosave' : 'common:notSaved')}</p>
        {person.id !== YOU_ID && (
          <Button look="warning" onClick={() => setAsking(true)}>
            <Icon name="trash" size={18} className="shrink-0" />
            <span className="truncate">{t('removePerson', { name })}</span>
          </Button>
        )}
      </div>
      {asking && (
        <Confirm
          title={t('removeTitle', { name })}
          text={t('removeText')}
          keepLabel={t('keep')}
          confirmLabel={t('remove')}
          onKeep={() => setAsking(false)}
          onConfirm={() => {
            back();
            void removePerson(person.id);
          }}
        />
      )}
    </Shell>
  );
}
