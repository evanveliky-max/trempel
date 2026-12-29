import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { displayName } from '../../app/displayName';
import { PageHeader } from '../../app/PageHeader';
import { Shell } from '../../app/Shell';
import { useApp } from '../../state/store';

export function PersonPage() {
  const { t } = useTranslation();
  const { id } = useParams();
  const person = useApp((s) => s.people.find((p) => p.id === id));
  if (!person) return null; // just removed, the page is about to change
  return <Shell header={<PageHeader title={displayName(person, t)} back="/profile" />} />;
}
