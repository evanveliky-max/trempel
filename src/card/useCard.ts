import { useTranslation } from 'react-i18next';
import { displayName } from '../app/displayName';
import { useLoad, type Loaded } from '../app/useLoad';
import { formatDate } from '../i18n/format';
import { likedIds } from '../domain/reactions';
import { useApp } from '../state/store';
import { getPhoto } from '../storage/photos';
import { renderCard, type CardPicture } from './render';

/** YYYY-MM-DD where the person is. */
function today(): string {
  const now = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

export interface Card extends CardPicture {
  day: string;
  names: string[];
}

/** The last one, so that it does not blink between two pages. */
let last: { key: string; card: Card } | null = null;

/** The card with what is on this phone now. */
export function useCard(): Loaded<Card> {
  const { t, i18n } = useTranslation('card');
  const { t: common } = useTranslation();
  const { people, activePersonId, reactions, picks } = useApp();
  const day = today();
  const names = people.map((p) => displayName(p, common));
  const key = JSON.stringify([i18n.language, day, people, activePersonId, reactions, picks]);
  const loaded = useLoad(key, async () => {
    if (last?.key === key) return last.card;
    const data = {
      date: day,
      people: people.map(({ name, relationship, style }) => ({ name, relationship, style })),
      activeIndex: Math.max(0, people.findIndex((p) => p.id === activePersonId)),
      likedIds: likedIds(reactions),
      picks,
    };
    // A photo that cannot be read is an error here: the card may be the only copy.
    const photos = await Promise.all(people.map((p) => (p.photoId ? getPhoto(p.photoId) : null)));
    const texts = { names, date: formatDate(new Date(), i18n.language), title: t('keep'), note: t('private') };
    const card = { ...(await renderCard(data, photos, texts)), day, names };
    last = { key, card };
    return card;
  });
  return loaded;
}
