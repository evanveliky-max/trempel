import type { TFunction } from 'i18next';
import { YOU_ID } from '../domain/people';
import type { Person } from '../domain/types';

export const displayName = (person: Person, t: TFunction): string => person.name || (person.id === YOU_ID ? t('you') : '');
