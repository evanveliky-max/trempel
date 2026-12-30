import { z } from 'zod';
import { MAX_NAME, MAX_PEOPLE } from '../domain/people';
import { MAX_PICKS } from '../domain/picks';
import { MAX_TEMPERATURE, MIN_TEMPERATURE } from '../domain/temperature';
import { AGE_GROUPS, AUDIENCES, CONDITIONS, type Person } from '../domain/types';
import type { CardVersion } from './layout';

/** Where the photo of a person is: drawn on the card (ratio = width / height), nowhere, or one of the drawn people of the app. */
export type CardPhoto = { ratio: number } | 'none' | 'demo-you' | 'demo-alex';

/** What the QR code holds. You is the first person. */
export interface CardData {
  /** YYYY-MM-DD */
  date: string;
  people: Omit<Person, 'id' | 'photoId'>[];
  photo: CardPhoto[];
  activeIndex: number;
  /** The newest last. */
  likedIds: string[];
  picks: string[];
}

export type CardErrorCode = 'no_qr' | 'not_a_card' | 'newer_version' | 'damaged';
export class CardError extends Error {
  readonly code: CardErrorCode;
  constructor(code: CardErrorCode) {
    super(code);
    this.name = 'CardError';
    this.code = code;
  }
}

/** The text is the same in both versions, the places on the picture differ (layout.ts). */
export const VERSION: CardVersion = 2;
/** Characters in a QR code with error correction M: a code of this size (version 25) survives strong compression, ... */
const COMFORTABLE = 997;
/** ... and this is the largest there is (version 40). */
export const LARGEST = 2331;

const optional = <T extends string>(values: readonly T[]) => z.enum(values).nullable();
const packed = z
  .tuple([
    z.iso.date(),
    z
      .array(
        z.tuple([
          z.string().max(MAX_NAME),
          z.string().max(MAX_NAME),
          optional([...AUDIENCES, 'any']),
          optional(AGE_GROUPS),
          z.number().int().min(MIN_TEMPERATURE).max(MAX_TEMPERATURE).nullable(),
          z.array(z.enum(CONDITIONS)),
          z.union([z.number().positive(), z.enum(['none', 'demo-you', 'demo-alex'])]),
        ]),
      )
      .min(1)
      .max(MAX_PEOPLE),
    z.number().int().nonnegative(),
    z.array(z.string().min(1)),
    z.array(z.string().min(1)).max(MAX_PICKS),
  ])
  .refine(([, people, active]) => active < people.length && people.every(([name], i) => i === 0 || name.trim() !== ''));

const pack = (d: CardData): unknown => [
  d.date,
  d.people.map(({ name, relationship, style: s }, i) => {
    const photo = d.photo[i];
    return [name, relationship, s.shoppingFor, s.ageGroup, s.temperatureC, s.conditions, typeof photo === 'object' ? photo.ratio : photo];
  }),
  d.activeIndex,
  d.likedIds,
  d.picks,
];

async function through(bytes: Uint8Array<ArrayBuffer>, stream: CompressionStream | DecompressionStream): Promise<Uint8Array<ArrayBuffer>> {
  const writer = stream.writable.getWriter();
  // Broken data makes reading fail, that is enough.
  writer.write(bytes).catch(() => {});
  writer.close().catch(() => {});
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}

async function toText(d: CardData): Promise<string> {
  const bytes = await through(new TextEncoder().encode(JSON.stringify(pack(d))), new CompressionStream('deflate-raw'));
  const base64 = btoa(String.fromCharCode(...bytes));
  return `TRM${VERSION}.${base64.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')}`;
}

/** leftOut: how many of the oldest likes had no room. */
export async function encodeCard(data: CardData): Promise<{ text: string; leftOut: number }> {
  const without = (n: number) => toText({ ...data, likedIds: data.likedIds.slice(n) });
  const all = await without(0);
  if (all.length <= COMFORTABLE) return { text: all, leftOut: 0 };
  // The smallest number of likes to leave out. If even all of them are not enough, the code gets larger.
  let low = 0;
  let high = data.likedIds.length;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if ((await without(middle)).length <= COMFORTABLE) high = middle;
    else low = middle;
  }
  return { text: await without(high), leftOut: high };
}

export async function decodeCard(text: string): Promise<{ version: CardVersion; data: CardData }> {
  const [, version, body] = text.match(/^TRM(\d+)\.(.*)$/s) ?? [];
  if (version === undefined || body === undefined) throw new CardError('not_a_card');
  if (Number(version) > VERSION) throw new CardError('newer_version');
  if (version !== '1' && version !== '2') throw new CardError('not_a_card');
  try {
    const bytes = Uint8Array.from(atob(body.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
    const json = new TextDecoder('utf-8', { fatal: true }).decode(await through(bytes, new DecompressionStream('deflate-raw')));
    const [date, people, activeIndex, likedIds, picks] = packed.parse(JSON.parse(json));
    const data: CardData = {
      date,
      people: people.map(([name, relationship, shoppingFor, ageGroup, temperatureC, conditions]) => ({
        name,
        relationship,
        style: { shoppingFor, ageGroup, temperatureC, conditions },
      })),
      photo: people.map((p) => (typeof p[6] === 'number' ? { ratio: p[6] } : p[6])),
      activeIndex,
      likedIds,
      picks,
    };
    return { version: version === '1' ? 1 : 2, data };
  } catch {
    throw new CardError('damaged');
  }
}
