import { YOU_ID } from '../domain/people';
import { emptyData } from '../state/demo';
import { useApp } from '../state/store';
import { putPhoto } from '../storage/db';
import type { FoundCard } from './read';

/** The card that was read and waits for a yes. It is not saved, a reload forgets it. */
let found: FoundCard | null = null;
export const foundCard = (): FoundCard | null => found;
export const setFoundCard = (card: FoundCard | null): void => {
  found = card;
};

/** Puts the card in place of everything on this phone. */
export async function restore({ data, photos }: FoundCard): Promise<void> {
  const people = await Promise.all(
    data.people.map(async (person, i) => {
      const photo = photos[i];
      return { ...person, id: i === 0 ? YOU_ID : crypto.randomUUID(), photoId: photo ? await putPhoto(photo) : null };
    }),
  );
  await useApp.getState().replaceAll({
    ...emptyData(),
    people,
    activePersonId: people[data.activeIndex]!.id,
    picks: data.picks,
    reactions: Object.fromEntries(data.likedIds.map((id) => [id, 'like'])),
  });
}
