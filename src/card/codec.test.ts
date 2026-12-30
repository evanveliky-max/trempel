import { expect, test } from 'vitest';
import type { Person } from '../domain/types';
import { decodeCard, encodeCard, type CardData } from './codec';

const person = (name: string, relationship = ''): CardData['people'][number] => ({
  name,
  relationship,
  style: { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] },
});
const full: Person['style'] = { shoppingFor: 'women', ageGroup: '55+', temperatureC: -12, conditions: ['rainy', 'snowy', 'windy', 'humid'] };
const card = (change: Partial<CardData> = {}): CardData => ({
  date: '2026-12-29',
  people: [person('')],
  photo: ['none'],
  activeIndex: 0,
  likedIds: [],
  picks: [],
  ...change,
});
/** Text that does not get shorter when it is packed. */
const noise = (length: number, from: number, range: number, seed: number) => {
  let x = seed + 1;
  const next = () => (x = (x * 48271) % 2147483647);
  for (let i = 0; i < 9; i++) next();
  return Array.from({ length }, () => String.fromCodePoint(from + (next() % range))).join('');
};

test('round trip keeps everything', async () => {
  const data = card({
    people: [{ ...person(''), style: full }, { ...person('Мама 👩‍👩‍👧', 'родина'), style: { ...full, shoppingFor: 'any', temperatureC: 0 } }, person('李雷')],
    photo: ['demo-you', { ratio: 0.75 }, 'none'],
    activeIndex: 1,
    likedIds: ['feed-coat', 'feed-dress'],
    picks: ['navy-blazer', 'white-t-shirt'],
  });
  const { text, leftOut } = await encodeCard(data);
  expect(text).toMatch(/^TRM2\.[\w-]+$/);
  expect(leftOut).toBe(0);
  expect(await decodeCard(text)).toEqual({ version: 2, data });
});

test('six people with the longest names fit', async () => {
  const people = Array.from({ length: 6 }, (_, i) => ({ ...person(noise(24, 0x4e00, 20000, i), noise(24, 0x4e00, 20000, i + 9)), style: full }));
  const data = card({ people, photo: people.map(() => ({ ratio: 0.563 })), picks: Array.from({ length: 5 }, (_, i) => noise(36, 97, 26, i)), likedIds: ['a'] });
  const { text, leftOut } = await encodeCard(data);
  expect(text.length).toBeLessThanOrEqual(2331);
  expect(leftOut).toBe(1);
  expect((await decodeCard(text)).data.people).toEqual(people);
});

test('likes that do not fit are left out, the oldest first', async () => {
  const likedIds = Array.from({ length: 200 }, (_, i) => noise(12, 97, 26, i));
  const { text, leftOut } = await encodeCard(card({ likedIds }));
  expect(text.length).toBeLessThanOrEqual(997);
  expect(leftOut).toBeGreaterThan(0);
  expect(leftOut).toBeLessThan(200);
  expect((await decodeCard(text)).data.likedIds).toEqual(likedIds.slice(leftOut));
  // One more would not fit.
  expect((await encodeCard(card({ likedIds: likedIds.slice(leftOut - 1) }))).leftOut).toBeGreaterThan(0);
});

test.each([
  ['', 'not_a_card'],
  ['https://example.com', 'not_a_card'],
  ['TRM.abc', 'not_a_card'],
  ['TRM0.abc', 'not_a_card'],
  ['TRM3.abc', 'newer_version'],
  ['TRM1.@@@', 'damaged'],
  ['TRM1.', 'damaged'],
  ['TRM1.AAAA', 'damaged'],
])('foreign code is refused: %s', async (text, code) => {
  await expect(decodeCard(text)).rejects.toMatchObject({ name: 'CardError', code });
});

test('a card with impossible data is refused', async () => {
  const bad: CardData[] = [
    card({ people: [], photo: [] }),
    card({ people: Array.from({ length: 7 }, () => person('A')), photo: Array.from({ length: 7 }, () => 'none') }),
    card({ activeIndex: 1 }),
    card({ photo: [] }),
    card({ picks: ['a', 'b', 'c', 'd', 'e', 'f'] }),
    card({ people: [person(''), person('')], photo: ['none', 'none'] }),
    card({ people: [person(''), person('x'.repeat(25))], photo: ['none', 'none'] }),
    card({ photo: [{ ratio: 0 }] }),
    card({ date: 'today' }),
    card({ people: [{ ...person(''), style: { ...full, temperatureC: 900 } }] }),
  ];
  for (const data of bad) {
    const { text } = await encodeCard(data);
    await expect(decodeCard(text), JSON.stringify(data).slice(0, 200)).rejects.toMatchObject({ code: 'damaged' });
  }
});

test('the text of a card saved on 29 Dec 2026 can still be read', async () => {
  // Never replace this text: people have such cards in their photos.
  const saved =
    'TRM1.Tc5BTgMxDADAr1S-4lTdhBT4ABfUF0Q5uGyqjZR1UJLtspz4AIfekXpE3PoAHrFv4AV9Aor2gmRZtiyPbUBu5FY0UsgHQGMAsMYYe8eA0NwLdQsoNBrIHMcJLG7Wd9qigflzvsw_82V1PZ--f98_rufTFyA8Uu_D9M_Q-gZQNmigG3rf1onndpH0VlVqR6--98ET0-opci7ExXN8qVzyjusS8QTIQwhLMhabtVLKWpRo4OBcK54jFcClbpPLGSrOdJzEPtCbS_V254sTReTOp7L84kRJccguZUDYpziyCJEOtbf2Dw';
  const { version, data } = await decodeCard(saved);
  expect(version).toBe(1);
  expect(data).toEqual({
    date: '2026-12-29',
    people: [
      { name: '', relationship: '', style: { shoppingFor: 'women', ageGroup: '18-34', temperatureC: -5, conditions: ['snowy'] } },
      { name: 'Мама 👩‍👧', relationship: 'Family', style: { shoppingFor: 'women', ageGroup: '55+', temperatureC: 21, conditions: ['humid', 'windy'] } },
      { name: 'Maximiliana Konstantinop', relationship: 'Friend', style: { shoppingFor: 'any', ageGroup: null, temperatureC: null, conditions: [] } },
    ],
    photo: [{ ratio: 0.75 }, { ratio: 0.563 }, { ratio: 1.333 }],
    activeIndex: 2,
    likedIds: ['feed-coat', 'feed-dress'],
    picks: ['navy-blazer', 'white-t-shirt', 'wine-trousers', 'brown-loafers'],
  });
});
