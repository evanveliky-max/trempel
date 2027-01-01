import type { OutfitPhoto } from '../../domain/types';

const files = import.meta.glob<string>('../../assets/looks/*.jpg', { eager: true, import: 'default' });

/** The photos are 1728x2304. Places of the prices are measured on a copy of 1500x2000. */
const WIDTH = 1500;
const HEIGHT = 2000;

type Tag = [productId: string, left: number, right: number, y: number];

/** Try-ons that the owner made with an AI. The prices are part of the picture: a new price needs a new picture.
 * Try-on lies over a part of the prices at the bottom left, so there the shoes can be tapped too. */
const TAGS: Record<string, Tag[]> = {
  'look-jacket': [
    ['tm-daniel-jacket', 379, 578, 502],
    ['tm-aaron-white', 753, 990, 640],
    ['tm-david-jeans', 864, 1101, 1248],
    ['rh-gym-hi-white', 397, 890, 1805],
  ],
  'look-dress': [
    ['rj-gabin-dress', 286, 585, 900],
    ['rj-nicoise-ballerinas', 874, 1190, 1767],
  ],
  'look-boots': [
    ['tm-amaia-dress', 210, 578, 635],
    ['rj-carla-boots', 281, 612, 1577],
    ['tm-ona-bag', 1076, 1347, 1101],
  ],
  'look-denim': [
    ['rj-samir-jacket', 313, 612, 624],
    ['tm-katha-shirt', 875, 1216, 723],
    ['tm-tori-skirt', 261, 602, 1315],
    ['rj-freestyle-sneakers', 870, 1168, 1738],
  ],
  'look-shirt': [
    ['tm-anto-shirt', 326, 614, 591],
    ['tm-max-pants', 885, 1154, 1240],
    ['rh-gym-black', 429, 922, 1786],
  ],
  /** No buttons over the prices: the owner did not ask for them (1 Jan 2027). */
  'look-olive': [],
  'look-fleece': [],
  'look-navy': [],
};

export const photoOf = (outfitId: string): OutfitPhoto | undefined =>
  TAGS[outfitId] && {
    url: files[`../../assets/looks/${outfitId}.jpg`]!,
    ratio: WIDTH / HEIGHT,
    tags: TAGS[outfitId].map(([productId, left, right, y]) => ({ productId, left: left / WIDTH, right: right / WIDTH, y: y / HEIGHT })),
  };
