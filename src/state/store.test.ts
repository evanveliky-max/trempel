import { deleteDB, openDB } from 'idb';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Thread } from './appData';
import type { Person } from '../domain/types';

/** A fresh copy of the modules is what a reload is for the app. The database stays. */
async function start() {
  vi.resetModules();
  const store = await import('./store');
  await store.bootstrap();
  const db = { ...(await import('../storage/savedData')), ...(await import('../storage/photos')) };
  opened.push(db.closeStorage);
  return { ...store, app: () => store.useApp.getState(), db };
}
/** The open copies of the app, like tabs. */
const opened: (() => void)[] = [];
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
  vi.useRealTimers();
  vi.restoreAllMocks();
  for (const close of opened.splice(0)) close();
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
  vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + 25 * 60 * 60 * 1000 });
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
  a.app().setThread({ messages: [{ id: 'u', kind: 'user', text: 'Hi' }, { id: 'w', kind: 'work', status: 'running', steps: [] }] });
  await a.saveNow();
  a.db.closeStorage();
  const b = await start();
  expect(b.app().thread!.messages.map((m) => m.kind === 'work' && m.status)).toEqual([false, 'failed']);
});

test('a conversation saved by an older version still opens', async () => {
  const a = await start();
  const image = { url: 'x.svg', ratio: 1 };
  const product = { id: 'p', name: 'Coat', shopName: 'Shop', shopUrl: null, priceCents: 100, category: 'tops', color: 'red', audiences: [], seasons: [], image };
  const outfit = { id: 'o', title: 'Old', note: null, audience: null, products: [product] };
  const saved = [{ id: 'u', kind: 'user', text: 'Hi' }, { id: 'w', kind: 'work', status: 'done', steps: [] }, { id: 'm', kind: 'outfit', outfit }];
  a.app().setThread({ messages: saved } as unknown as Thread);
  await a.saveNow();
  a.db.closeStorage();
  const b = await start();
  expect(b.app().thread!.messages).toEqual([saved[0], { ...saved[2], variants: [] }]);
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

/** The next writes fail, as with a full phone or after iOS has dropped the connection. */
function failWrites(times: number, store?: 'state' | 'photos') {
  const real = IDBDatabase.prototype.transaction;
  const spy = vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(function (this: IDBDatabase, names, mode) {
    if (mode === 'readwrite' && (!store || [names].flat().includes(store)) && times-- > 0) throw new DOMException('gone', 'InvalidStateError');
    return real.call(this, names, mode);
  });
  return spy;
}

test('a lost connection is opened again and the change is saved', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  failWrites(1);
  app().togglePick('a');
  await vi.waitFor(async () => expect((await stored()).picks).toEqual(['a']));
  expect(app().storageOk).toBe(true);
});

test('when nothing can be saved, the app says so once, goes on and saves later', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  const spy = failWrites(Infinity);
  app().togglePick('a');
  await vi.waitFor(() => expect(app().storageOk).toBe(false));
  await new Promise((r) => setTimeout(r, 50));
  expect(spy.mock.calls.length).toBeLessThan(5);
  spy.mockRestore();
  app().togglePick('b');
  await vi.waitFor(async () => expect((await stored()).picks).toEqual(['a', 'b']));
  expect(app().storageOk).toBe(true);
});

test('two tabs: what the other one saved is not lost', async () => {
  const a = await start();
  const b = await start();
  b.app().addPerson(person('Mum'));
  await b.saveNow();
  a.app().togglePick('a');
  await vi.waitFor(() => expect(a.app().people.map((p) => p.name)).toEqual(['', 'Alex', 'Mum']));
  a.app().togglePick('b');
  await vi.waitFor(async () => expect(await stored()).toMatchObject({ picks: expect.arrayContaining(['b']), people: [{}, {}, { name: 'Mum' }] }));
});

test('two tabs: deleted data does not come back from the other one', async () => {
  const a = await start();
  const b = await start();
  await b.app().wipe();
  a.app().togglePick('a');
  await a.saveNow();
  await vi.waitFor(() => expect(a.app().people).toHaveLength(1));
  expect((await stored()).people).toHaveLength(1);
});

test('two tabs: a photo that the other one has not saved yet is not deleted', async () => {
  const a = await start();
  const photoId = await a.db.putPhoto(png());
  await start();
  expect(await raw((db) => db.getKey('photos', photoId))).toBe(photoId);
});

test('without room for a new photo the old one stays', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app, db } = await start();
  const old = app().people[0]!.photoId!;
  failWrites(Infinity, 'photos');
  await expect(db.savePhoto(png())).rejects.toThrow();
  expect(app().people[0]!.photoId).toBe(old);
  expect(await raw((d) => d.count('photos'))).toBe(2);
});

test('old photos are deleted only when the new state is saved', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  failWrites(Infinity, 'state');
  await app().removePerson('alex');
  expect(await raw((d) => d.count('photos'))).toBe(2);
});

test('replacing everything changes nothing if it cannot be saved', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  failWrites(Infinity, 'state');
  await expect(app().replaceAll({ ...app(), people: [app().people[0]!], activePersonId: 'you' })).rejects.toThrow();
  expect(app().people).toHaveLength(2);
  expect(await raw((d) => d.count('photos'))).toBe(2);
});

test('deleting says when it did not work', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  failWrites(Infinity);
  await expect(app().wipe()).rejects.toThrow();
  expect(app().people).toHaveLength(2);
});

test('one unreadable part does not take the rest with it', async () => {
  const a = await start();
  a.app().addPerson(person('Mum'));
  a.app().togglePick('a');
  a.app().react('feed-coat', 'like');
  await a.saveNow();
  a.db.closeStorage();
  const good = await stored();
  const people = [...good.people, { id: 'x', name: 5 }];
  await raw((db) => db.put('state', { ...good, people, activePersonId: 'x', thread: { messages: [{ kind: 'oops' }] }, reactions: { ...good.reactions, b: 'oops' }, result: 7 }, 'app'));
  const { app } = await start();
  expect(app().people.map((p) => p.name)).toEqual(['', 'Alex', 'Mum']);
  expect(app()).toMatchObject({ activePersonId: 'you', picks: ['a'], reactions: { 'feed-coat': 'like' }, thread: null, result: null, storageOk: true });
  expect(await raw((db) => db.count('photos'))).toBe(2);
});

test('an unknown value in the style does not cost the person', async () => {
  const a = await start();
  a.db.closeStorage();
  const good = await stored();
  const alex = { ...good.people[1], relationship: 5, style: { shoppingFor: 'men', ageGroup: '200+', temperatureC: 21, conditions: ['rainy', 'meteors'] } };
  await raw((db) => db.put('state', { ...good, people: [good.people[0], alex] }, 'app'));
  expect((await start()).app().people[1]).toEqual({
    ...good.people[1],
    relationship: '',
    style: { shoppingFor: 'men', ageGroup: null, temperatureC: 21, conditions: ['rainy'] },
  });
});

test('an empty list of people starts anew and saving works', async () => {
  const a = await start();
  a.db.closeStorage();
  const good = await stored();
  await raw((db) => db.put('state', { ...good, people: [] }, 'app'));
  const { app } = await start();
  expect(app().people).toHaveLength(2);
  expect(app().storageOk).toBe(true);
});

test('a person whose photo is lost can get a new one', async () => {
  const a = await start();
  const id = a.app().people[1]!.photoId!;
  a.db.closeStorage();
  await raw((db) => db.delete('photos', id));
  expect((await start()).app().people[1]!.photoId).toBeNull();
});

test('a photo that cannot be read is an error, not a missing photo', async () => {
  const a = await start();
  const id = a.app().people[1]!.photoId!;
  a.db.closeStorage();
  const b = await start();
  vi.spyOn(IDBDatabase.prototype, 'transaction').mockImplementation(() => {
    throw new DOMException('gone', 'InvalidStateError');
  });
  await expect(b.db.getPhoto(id)).rejects.toThrow();
});

test('a step the stylist was busy with waits again after a reload', async () => {
  const a = await start();
  const steps = [{ step: 1 as const, status: 'active' as const, detail: null, swatches: [] }];
  a.app().setThread({ messages: [{ id: 'w', kind: 'work', status: 'running', steps }] });
  await a.saveNow();
  a.db.closeStorage();
  expect((await start()).app().thread!.messages[0]).toMatchObject({ status: 'failed', steps: [{ status: 'waiting' }] });
});

test('an open tab does not stand in the way of a newer version of the app', async () => {
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { app } = await start();
  const newer = await openDB('trempel', 2);
  expect(newer.version).toBe(2);
  app().togglePick('a');
  await vi.waitFor(() => expect(app().storageOk).toBe(false));
  expect((await newer.get('state', 'app')).picks).toEqual([]);
  newer.close();
});
