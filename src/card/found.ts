import { YOU_ID } from '../domain/people';
import { emptyData } from '../state/demo';
import { useApp } from '../state/store';
import { deletePhoto, savePhoto } from '../storage/photos';
import type { FoundCard } from './read';

/** The card that was read and waits for a yes. It is not saved, a reload forgets it. */
let found: FoundCard | null = null;
export const foundCard = (): FoundCard | null => found;
export const setFoundCard = (card: FoundCard | null): void => {
  found = card;
};

/** Puts the card in place of everything on this phone. Fails, and changes nothing, if there is no room. */
export async function restore({ data, photos }: FoundCard): Promise<void> {
  const added: string[] = [];
  try {
    const people = [];
    for (const [i, person] of data.people.entries()) {
      const photo = photos[i];
      const photoId = photo ? await savePhoto(photo) : null;
      if (photoId) added.push(photoId);
      people.push({ ...person, id: i === 0 ? YOU_ID : crypto.randomUUID(), photoId });
    }
    await useApp.getState().replaceAll({
      ...emptyData(),
      people,
      activePersonId: people[data.activeIndex]!.id,
      picks: data.picks,
      reactions: Object.fromEntries(data.likedIds.map((id) => [id, 'like'])),
    });
  } catch (e) {
    await Promise.all(added.map(deletePhoto));
    throw e;
  }
}
