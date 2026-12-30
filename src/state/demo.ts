import alexFigure from '../assets/figures/alex.svg?raw';
import youFigure from '../assets/figures/you.svg?raw';
import { EMPTY_STYLE, YOU_ID } from '../domain/people';
import type { Person } from '../domain/types';
import { putPhoto } from '../storage/photos';
import type { AppData } from './appData';

const svg = (text: string) => new Blob([text], { type: 'image/svg+xml' });
export const demoYouPhoto = () => svg(youFigure);
export const demoAlexPhoto = () => svg(alexFigure);

const emptyYou = (): Person => ({ id: YOU_ID, name: '', relationship: '', style: EMPTY_STYLE, photoId: null });

export const emptyData = (): AppData => ({
  version: 1,
  people: [emptyYou()],
  activePersonId: YOU_ID,
  picks: [],
  reactions: {},
  thread: null,
  result: null,
});

/** The people of the design, so that a first visit has something to show. */
export async function demoData(): Promise<AppData> {
  return {
    ...emptyData(),
    people: [
      { ...emptyYou(), photoId: await putPhoto(demoYouPhoto()) },
      {
        id: 'alex',
        name: 'Alex',
        relationship: 'Friend',
        style: { shoppingFor: 'men', ageGroup: '18-34', temperatureC: null, conditions: ['rainy'] },
        photoId: await putPhoto(demoAlexPhoto()),
      },
    ],
  };
}
