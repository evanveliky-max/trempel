import { deleteDB, openDB } from 'idb';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Person } from '../domain/types';

/** A fresh copy of the modules is what a reload is for the app. The database stays. */
async function start() {
  vi.resetModules();
  const store = await import('./store');
  await store.bootstrap();
  return { ...store, app: () => store.useApp.getState(), db: await import('../storage/db') };
}
async function raw<T>(fn: (db: Awaited<ReturnType<typeof openDB>>) => Promise<T>) {
  const db = await openDB('trempel');
  try {
    return await fn(db);
  } finally {
    db.close();
  }
}
const stored = () => raw((db) => db.get('state', 'app'));
const person = (name: string): Omit<Person, 'id'> => ({
  name,
  relationship: '',
  photoId: null,
  style: { shoppingFor: null, ageGroup: null, temperatureC: null, conditions: [] },
});
const png = () => new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });

beforeEach(async () => {
  await deleteDB('trempel', { blocked: () => {} });
});
afterEach(async () => {
  const { closeStorage } = await import('../storage/db');
  closeStorage();
  vi.restoreAllMocks();
});

test('first start has You and Alex with photos', async () => {
  const { app, db } = await start();
  expect(app().people.map((p) => p.id)).toEqual(['you', 'alex']);
  expect(app().people[1]).toMatchObject({
    name: 'Alex',
    relationship: 'Friend',
    style: { shoppingFor: 'men', ageGroup: '18-34', temperatureC: null, conditions: ['rainy'] },
  });
  for (const p of app().people) expect((await db.getPhoto(p.photoId!))?.type).toBe('image/svg+xml');
  expect(app().storageOk).toBe(true);
});

test('state and photos survive a restart', async () => {
  const a = await start();
  a.app().togglePick('navy-blazer');
  a.app().setActivePerson('alex');
  const photoId = await a.db.putPhoto(png());
  a.app().updatePerson('you', { photoId });
  await a.saveNow();
  a.db.closeStorage();

  const b = await start();
  expect(b.app().picks).toEqual(['navy-blazer']);
  expect(b.app().activePersonId).toBe('alex');
  const photo = await b.db.getPhoto(photoId);
  expect(photo?.type).toBe('image/png');
  expect([...new Uint8Array(await photo!.arrayBuffer())]).toEqual([1, 2, 3]);
});

test('changes are saved by themselves', async () => {
  const { app } = await start();
  app().togglePick('navy-blazer');
  await vi.waitFor(async () => expect((await stored()).picks).toEqual(['navy-blazer']));
});

test('photos nobody uses are cleaned up at start', async () => {
  const a = await start();
  const orphan = await a.db.putPhoto(png());
  a.db.closeStorage();
  const b = await start();
  expect(await b.db.getPhoto(orphan)).toBeNull();
  expect(await raw((db) => db.count('photos'))).toBe(2);
});

test('wipe leaves one empty You and no photos', async () => {
  const { app } = await start();
  app().togglePick('a');
  app().react('feed-coat', 'like');
  await app().wipe();
  expect(app().people).toEqual([{ id: 'you', ...person('') }]);
  expect(app()).toMatchObject({ activePersonId: 'you', picks: [], reactions: {}, thread: null, result: null });
  expect(await raw((db) => db.count('photos'))).toBe(0);
  expect((await stored()).people).toHaveLength(1);
});

test('after a wipe the demo people do not come back', async () => {
  const a = await start();
  await a.app().wipe();
  a.db.closeStorage();
  expect((await start()).app().people.map((p) => p.id)).toEqual(['you']);
});

test('broken stored data falls back to demo data', async () => {
  const a = await start();
  a.db.closeStorage();
  await raw((db) => db.put('state', { version: 1, people: 'oops' }, 'app'));
  const { app } = await start();
  expect(app().people.map((p) => p.id)).toEqual(['you', 'alex']);
  expect(app().storageOk).toBe(true);
});

test('data from a newer version is not overwritten', async () => {
  const a = await start();
  a.db.closeStorage();
  const newer = { version: 2, something: 'new' };
  await raw((db) => db.put('state', newer, 'app'));
  const b = await start();
  expect(b.app().storageOk).toBe(false);
  b.app().togglePick('a');
  await b.saveNow();
  expect(b.app().picks).toEqual(['a']);
  expect(await stored()).toEqual(newer);
});

test('works without storage until the tab is closed', async () => {
  vi.spyOn(indexedDB, 'open').mockImplementation(() => {
    throw new Error('blocked');
  });
  const { app, db, saveNow } = await start();
  expect(app().storageOk).toBe(false);
  expect(app().people).toHaveLength(2);
  const id = await db.putPhoto(png());
  expect(await db.getPhoto(id)).not.toBeNull();
  app().togglePick('a');
  await saveNow();
  expect(app().picks).toEqual(['a']);
});

test('You cannot be removed', async () => {
  const { app } = await start();
  await app().removePerson('you');
  expect(app().people.map((p) => p.id)).toEqual(['you', 'alex']);
});

test('removing the active person makes You active and deletes the photo', async () => {
  const { app, db } = await start();
  const photoId = app().people[1]!.photoId!;
  app().setActivePerson('alex');
  await app().removePerson('alex');
  expect(app().activePersonId).toBe('you');
  expect(await db.getPhoto(photoId)).toBeNull();
});

test('removing a person removes the try-on that shows them, not the one of somebody else', async () => {
  const { app, db } = await start();
  const image = await db.putPhoto(png());
  const result = { beforeId: app().people[1]!.photoId!, imageId: image, productIds: ['a'], personId: 'alex', fromChat: false };
  app().setResult({ ...result, personId: 'you' });
  const kim = app().addPerson({ name: 'Kim', relationship: '', photoId: null, style: app().people[0]!.style })!;
  await app().removePerson(kim);
  expect(app().result).not.toBeNull();
  app().setResult(result);
  await app().removePerson('alex');
  expect(app().result).toBeNull();
  expect(await db.getPhoto(image)).toBeNull();
});

test('a replaced photo is deleted, but not while the last result shows it', async () => {
  const { app, db } = await start();
  const old = app().people[0]!.photoId!;
  const image = await db.putPhoto(png());
  app().setResult({ beforeId: old, imageId: image, productIds: ['a'], personId: 'you', fromChat: false });
  app().updatePerson('you', { photoId: await db.putPhoto(png()) });
  await new Promise((r) => setTimeout(r, 20));
  expect(await db.getPhoto(old)).not.toBeNull();
  app().setResult(null);
  await vi.waitFor(async () => expect(await db.getPhoto(old)).toBeNull());
  expect(await db.getPhoto(image)).toBeNull();
});

test('a seventh person is refused', async () => {
  const { app } = await start();
  for (const n of ['3', '4', '5', '6']) expect(app().addPerson(person(n))).not.toBeNull();
  expect(app().addPerson(person('7'))).toBeNull();
  expect(app().people).toHaveLength(6);
});

test('replaced picks can be brought back', async () => {
  const { app } = await start();
  expect(app().replacePicks(['a'])).toBe(false);
  expect(app().replacePicks(['b', 'c'])).toBe(true);
  expect(app().picks).toEqual(['b', 'c']);
  app().undoPicks();
  expect(app().picks).toEqual(['a']);
  expect(app().replacePicks(['a'])).toBe(false);
});

test('work of the stylist that a reload cut off is marked as failed', async () => {
  const a = await start();
  const message = (status: 'running' | 'done') => ({ id: status, kind: 'work' as const, status, steps: [] });
  a.app().setThread({ messages: [{ id: 'u', kind: 'user', text: 'Hi' }, message('done'), message('running')] });
  await a.saveNow();
  a.db.closeStorage();
  const b = await start();
  expect(b.app().thread!.messages.map((m) => m.kind === 'work' && m.status)).toEqual([false, 'done', 'failed']);
});

test('adding to the picks is not replacing them, and a swapped product stays picked', async () => {
  const { app } = await start();
  app().togglePick('a');
  expect(app().replacePicks(['a', 'b'])).toBe(false);
  expect(app().replacePicks(['b', 'c'])).toBe(true);
  app().swapPick('b', 'd');
  expect(app().picks).toEqual(['d', 'c']);
  app().swapPick('d', 'c');
  expect(app().picks).toEqual(['c']);
  app().swapPick('x', 'y');
  expect(app().picks).toEqual(['c']);
});
